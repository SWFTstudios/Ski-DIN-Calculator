/* How hard a flip is thrown. Pushing the stick, or already holding it as you leave the lip, is one long flip that takes the whole flight, stretched out.
   Only a flick makes more of them: the stick thrown out faster than anyone eases it, or pushed again while you go round. That is also how keys do it, since
   a key is always as fast as itself: tap it twice.
     whip      0 a push, to 1 everything you have
     whipDir   the way it was thrown, + forward
     whipAge   seconds since
     longFlip  going over slowly and stretched out
     pullIn   how far you have pulled in on a long flip, 0 long like Superman to 1 a ball
     eased     seconds the stick has been held part of the way. From then on how far it is pushed is how tight you are
     zip       how much of the pull you have used: hauling yourself in by hand adds a little turn, zipped is this moment's share of it
     longW     radians a second a guided long flip turns while stretched                                                                              */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), full=2*Math.PI;
export const WHIP={whip:0,whipDir:0,whipAge:9,longFlip:false,whipWas:0,whipRise:-1,whipOut:9,whipLast:0,pullIn:0,tuckIn:false,eased:0,longW:0,zip:0,zipped:1};
export const LEAST=.75;                          // seconds of air a pushed flip needs. With less, only a flick will do
const QUICK=.024, EASY=.06, AGAIN=.55;           // seconds over the main part of the push, .2 to .8: a full flick, and no flick at all. What a second push is worth
export function feelWhip(p,dt){
  const y=p.gas, size=Math.abs(y), was=p.whipWas, way=Math.sign(y);p.whipWas=y;p.whipAge+=dt;p.whipOut+=dt;
  if(size<=.2){p.whipRise=0;return;}
  const from=y*was>0?Math.abs(was):0, step=dt/Math.max(1e-6,size-from), start=from<=.2;if(y*was<0)p.whipRise=0;
  if(p.whipRise<0)return;
  p.whipRise+=dt;if(start)p.whipRise-=(.2-from)*step;if(size<.8)return; // the stick is only read now and then: work out when it passed
  if(size>from)p.whipRise-=(size-.8)*step;
  // Straight from nothing to all the way in one step is a thumb put down on the edge of the pad, not a flick.
  const placed=Math.abs(was)<.02, fast=placed?0:clamp((EASY-p.whipRise)/(EASY-QUICK)), round=p.surface==='air'&&p.pitch*y*p.face>.1;
  const again=p.whipLast===way&&(p.whipOut<.45||round)?AGAIN:0, more=Math.abs(p.move)<size*1.1?Math.max(fast,again):0;
  // Upright with the snow nearly there, the stick only tips your ends for a press, however quick it is.
  const late=p.surface==='air'&&p.left<.45&&Math.abs(p.pitch)<.3&&Math.abs(p.flip)<3&&p.airTime>.15;
  p.whipRise=-1;p.whipOut=0;p.whipLast=way;if(!more||p.plain||late)return;
  p.whip=clamp((p.whipDir===way?p.whip:0)+more);p.whipDir=way;p.whipAge=0;
}
// Leaving the snow: a flick right at the lip still counts, an older one was for something else.
export const startWhip=p=>{p.longFlip=p.tuckIn=false;p.pullIn=p.eased=p.longW=p.zip=0;p.whipLast=0;if(p.whipAge>.16)p.whip=0;};
// The turn that brings the rest of `n` flips round just before the snow does.
export const fill=(p,n=1)=>Math.max(0,n*full-Math.abs(p.pitch))/Math.max(.3,p.left-.12);
/* A long flip is stretched like Superman until there is only just time to pull in and finish it, and opens again for the snow. The same turn goes about
   twice as fast in a ball. Pulled in all the way
   round, one becomes two. Held part of the way, the stick is yours to mix: further is tighter and faster, easing off is longer and slower.
   `slow` is the turn when stretched, `y` the stick the way you are going over, `rate` how fast a shape turns and LONG the stretched one. */
export const LONG=.02, GLIDE=.75; // the stretched shape, and how much of the turn a flight needs is thrown: the tuck makes up the rest
export const rate=k=>.55+.85*k;  // how fast a shape turns: about two and a half times as fast shut tight as wide open
export function tuckNow(p,y,slow,dt,helped){
  const size=Math.abs(y), way=Math.sign(slow)||1, left=p.left-.2;
  if(size>.2&&size<.72)p.eased+=dt;
  const round=((p.pitch*way)%full+full)%full, rest=round>full-.12?0:full-round, k=(rest/Math.max(.02,Math.abs(slow)/rate(LONG)*left)-.55)/.85;
  if(!p.tuckIn)p.tuckIn=left>.05&&k>.8&&k<1.4&&Math.abs(p.pitch)>.5;else if(k<.2||k>1.8||left<=.02)p.tuckIn=false;
  const late=helped&&Math.abs(p.pitch)>6&&round<2&&rest>Math.abs(slow)/rate(LONG)*rate(1)*1.05*(p.left-.05); // with help you never start another one there is no time for
  const hand=p.eased>.15&&y*way>0&&!late?clamp((size-.72)/.22):0, want=y*way<-.25||left<.04?0:Math.max(hand,p.tuckIn?1:0);
  const had=p.zip;p.zip=Math.min(1,had+hand*dt/.4);p.zipped=(1+.2*p.zip)/(1+.2*had);
  return p.pullIn+=(want-p.pullIn)*(1-Math.exp(-9*dt));
}
export const whipped=(p,least,most)=>least+(most-least)*p.whip**1.5;
