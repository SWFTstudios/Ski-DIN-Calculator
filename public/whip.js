/* How hard a flip is thrown. Pushing the stick, or already holding it as you leave the lip, is one long flip that takes the whole flight, stretched out.
   Only a flick makes more of them: the stick thrown out faster than anyone eases it, or pushed again while you go round. That is also how keys do it, since
   a key is always as fast as itself: tap it twice.
     whip      0 a push, to 1 everything you have
     whipDir   the way it was thrown, + forward
     whipAge   seconds since
     longFlip  going over slowly and stretched out                                                                                                    */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), full=2*Math.PI;
export const WHIP={whip:0,whipDir:0,whipAge:9,longFlip:false,whipWas:0,whipRise:-1,whipOut:9,whipLast:0};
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
export const startWhip=p=>{p.longFlip=false;p.whipLast=0;if(p.whipAge>.16)p.whip=0;};
// The turn that brings the rest of `n` flips round just before the snow does.
export const fill=(p,n=1)=>Math.max(0,n*full-Math.abs(p.pitch))/Math.max(.3,p.left-.12);
export const whipped=(p,least,most)=>least+(most-least)*p.whip**1.5;
