/* Knuckle hucks: low, slow tricks over the rounded edge of a landing, or off a roller. Read off film of contests and local parks (docs/knuckles.md).
   Nothing here makes you float. Past a knuckle the snow drops away almost as fast as you do, so a small pop stays low for a second or more.
   What a rider does with that second:
     trail   -1 to 1   the end you were pressing stays tipped down to the snow, + the nose
     skim     0 to 1   that end is scraping
     hands    0 to 1   laid back with a hand on the snow on skis, both hands down in front on a board
   These three are plain numbers, so replays, ghosts and friends' screens draw the same thing. `huck` keeps the tally until you land. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt));
export const HUCK={over:false,crest:null,trail:0,skim:0,hands:0,huck:null,lastHuck:null};
export const SOFT=.72;     // share of a full pop used here: legs only, no ramp to push against
export const LOW=1.15;     // metres over the snow a hand can still get down from
const STEEP=.6, GRAZE=.07; // most an end tips down, in radians, and how near the snow counts as touching
// The knuckle or roller you are on, from where it starts to climb.
export const crestAt=(p,course)=>course.open?null:course.features.find(f=>(f.kind==='knuckle'?p.s>f.s+f.lip*.35:f.kind==='roller'&&p.s>f.s)&&p.s<f.s+f.end&&Math.abs(p.x-f.x)<f.width/2+1)||null;
// Called as you leave the snow, while the press is still there to read.
export function leave(p,popped){
  p.over=!!p.crest;p.trail=p.over&&p.loaded?p.loaded:0;p.skim=0;
  p.huck=p.over?{name:p.crest.name||'',from:p.yaw-(p.loaded?p.pivotTurn:0),butter:p.loaded,popped,skim:0,end:0,drag:0,high:0,pushed:false}:null;
}
export const reaching=p=>p.over&&p.held&&!p.carry&&(p.sector===null||p.sector==='rest')&&!p.slip&&p.airTime>.1&&p.left>.3&&Math.abs(p.flip)<4&&Math.abs(p.pitch)<1;
// One step in the air. `clear` is how far the feet are over the snow.
export function floatOver(p,clear,dt){
  const h=p.huck;if(!h||p.slip){p.trail=p.skim=0;p.hands=follow(p.hands,0,12,dt);return;}
  h.high=Math.max(h.high,clear);
  const down=reaching(p)&&clear<LOW&&(h.drag<.75||p.hands<.1); // arms only hold you up for so long
  p.hands=clamp(p.hands+(down?dt/.2:-dt/.24),0,1);
  if(p.hands>.7&&clear<.95){h.drag+=dt;p.v=Math.max(0,p.v-.9*dt);}
  else if(!down&&h.drag>.15&&!h.pushed){h.pushed=true;p.vy+=.45;} // the push off the hand is what brings you upright again
  // The stick forward or back keeps that end down. Let go and it comes up by itself.
  const ask=Math.abs(p.gas)>.25&&Math.abs(p.move)<.8*Math.abs(p.gas)&&(p.dipFree||h.butter)?Math.sign(p.gas):0;
  // Out of a turning butter it stays down for the first half turn, then the body closes up and the ends level out.
  p.trail=follow(p.trail,p.left<.16&&!ask?0:ask,ask?9:p.airTime<(h.butter?.5:.3)&&p.left>.2?1:6,dt);
  const end=clear-p.skiHalf*Math.abs(Math.sin(p.pitch));
  const on=Math.abs(p.trail)>.25&&end<GRAZE&&clear<p.skiHalf*Math.sin(STEEP)+GRAZE;
  p.skim=follow(p.skim,on?1:0,on?30:14,dt);
  if(on){h.skim+=dt;h.end=Math.sign(p.trail);p.v=Math.max(0,p.v-.5*dt);}
}
/* How far off straight you can come down and still ride it out, in radians. Low and gentle, the edges just slide round under you. */
export const FORGIVE=1.5;
export const kindly=(p,hit)=>p.over&&hit<3.6&&(!p.huck||p.huck.high<1.3);
// How far to tip, so the end only just reaches the snow.
export const tipTo=(p,clear)=>Math.sign(p.trail)*Math.min(STEEP*Math.min(1,Math.abs(p.trail)*1.5),Math.asin(clamp((clear+.03)/p.skiHalf,0,.95)));
/* What it was called and what it earned, or null when there was nothing to it. `yaw` is which way you face as you touch down.
   A butter and the spin after it count as one trick, the way riders count them. */
export function tally(p,yaw){
  const h=p.huck;if(!h)return null;
  const sw=Math.cos(h.from)<0, turned=Math.round((yaw-h.from)/Math.PI)*180, parts=[];let points=0;
  const end=h.butter||h.skim>.2&&h.end, say=(end>0?'nose':'tail')+(turned&&h.butter?' butter '+Math.abs(turned)+'°':h.skim>.2?' drag':' press');
  if(end)parts.push((sw?'Switch ':'')+say);
  if(h.drag>.12){parts.push(p.board?'Tripod':'Hand drag');points+=140+Math.round(Math.min(.7,h.drag)*300);}
  if(h.skim>.12)points+=Math.round(Math.min(1.2,h.skim)*150);
  const low=h.popped&&p.airTime>.6&&h.high<1.1;if(low)points+=Math.round(p.airTime*80);
  if(parts.length)parts[0]=parts[0][0].toUpperCase()+parts[0].slice(1);
  return {name:h.name,parts,points,butter:h.butter,turned,float:p.airTime,high:h.high,drag:h.drag,skim:h.skim,low};
}

/* ---------- the poses ----------
   Written like the ones in moves.js: shares of the rider's height, x left, y up from the soles, z the way the chest faces, a foot is
   [x, y, z, pitch, yaw, roll]. `lay` then tips the whole body, back on skis and forward on a board. */
const base={twist:0,tilt:0,look:0,nod:0,lay:0,roll:0,sink:0,knee:0};
// Sat deep and thrown back, almost flat, knees folded, one hand on the snow behind the shoulder and the other out for balance. Eyes on the hand.
const LAID={...base,hip:[0,.47,-.02],lean:.12,twist:.3,tilt:.1,look:.55,nod:-.1,lay:-1.2,hands:[[.33,.63,-.32],[-.36,.72,.12]],feet:[[.05,.17,.13,.72,0,0],[-.05,.15,.1,.72,0,0]],reach:.25,most:.54};
// Folded forward off the toes, both hands down in front, the board swinging round above them.
const TRIPOD={...base,hip:[0,.44,.0],lean:.5,nod:-.35,lay:.86,hands:[[.17,.55,.42],[-.17,.55,.42]],feet:[[0,.1,-.1,.3,0,0],[0,.1,-.1,.3,0,0]],reach:.34,most:.5};
// `clear` is how far the feet are over the snow. The body comes down until the hands are on it, as far as a deep crouch goes.
export function dragging(p,clear,H,pivot){
  if(!(p.hands>.001))return null;
  const k=p.board?TRIPOD:LAID, w=p.hands*p.hands*(3-2*p.hands);
  return {...k,w,sink:-Math.min(k.most,Math.max(0,(clear+pivot)/H-k.reach))};
}
