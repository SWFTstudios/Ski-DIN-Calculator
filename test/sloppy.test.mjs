// Rails with Help Off, ridden by thumbs that see things late, shake, and pop too early or too late. Nobody normal rides like a computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
import {spawn,advance,loadPad,release} from '../public/freeride.js';
const DT=1/120, cl=(x,a=-1,b=1)=>Math.max(a,Math.min(b,x));
const bar=(s,x,len,h=.45)=>({kind:'rail',name:'R'+s,s,x,w:.08,h,bare:true,street:true,parts:[['down',len]]});
/* `late`: s until the thumb answers what the eyes saw. `popped`: m before the end of the rail you pop. `aim`: m off its line. */
function thumb(course,seed,{late=.24,shake=.22,popped=2.6,aim=0,turn=0,then,v=7.2,level='advanced'}={}){
  let r=seed*48271%2147483647+11;const rnd=()=>(r=r*16807%2147483647)/2147483647, chance=Math.random;Math.random=rnd;
  const f=course.rails[0], end=f.s+f.on, p=Object.assign(spawn(course,end-10,f.x+aim),{own:true,going:true,level,v}), seen=[], rode=[];p.vy=p.v*course.pitch(p.s);let move=0,noise=0,at=0,done=false,fell='';
  try{for(let t=0;t<6&&!fell;t+=DT){
    seen.push([p.tip,p.tipV,p.yaw-p.turn,p.surface,p.spin]);const z=seen[Math.max(0,seen.length-1-Math.round(late/DT))];let want=0;noise+=-3*noise*DT+Math.sqrt(DT)*(rnd()+rnd()+rnd()-1.5)*3.2*shake;
    if(p.rail){
      if(rode.at(-1)!==p.rail){rode.push(p.rail);at=t;done=false;}
      const felt=z[0]+z[1]*.3;want=Math.abs(felt)>.12?cl(-2*felt):0;
      if(then&&rode.length===1&&!done){const left=.8-(t-at);if(left<.32)want=then;if(left<.3&&!p.held)loadPad(p,0,0,course);if(left<=0){release(p,course);done=true;}}
    }else if(p.surface==='air'){if(!rode.length&&turn&&(z[3]!=='air'||Math.abs(z[2])+Math.abs(z[4])*(.1+late*.75)<Math.PI/2))want=turn;}
    else if(rode.length){if(t-at>.4)break;}
    else{const d=end-p.s;if(d<popped+2.2&&!p.held&&!done)loadPad(p,0,0,course);if(d<popped&&!done){release(p,course);done=true;if(turn)want=turn;}if(d<-3)break;}
    move+=(want-move)*(1-Math.exp(-DT/.05));p.move=cl(move+(rode.length?noise:0));p.gas=0;advance(p,course,DT);
    if(p.stats.falls||p.slip)fell=p.msg||'slipped';
  }}finally{Math.random=chance;}
  return {fell,rode:rode.length,p};
}
const share=(n,go,ok)=>{let k=0;for(let i=1;i<=n;i++)k+=ok(go(i))?1:0;return k/n;};
const one=plainSlope(6,[bar(100,0,9)]), two=plainSlope(6,[bar(100,0,12),bar(103,2,14)]), rides=r=>r.rode&&!r.fell;
test('A pop anywhere from one to four metres before a bare rail gets you onto it',()=>{
  for(const h of [.3,.45,.6])for(const popped of [1.1,2,3,3.9]){const r=thumb(plainSlope(5,[bar(100,0,9,h)]),3,{popped,late:.15,shake:.05});assert.ok(rides(r),`${h} m high from ${popped} m: ${r.fell}`);}
});
test('A normal thumb rides most rails with Help Off, straight and sideways',()=>{
  const straight=share(60,i=>thumb(one,i,{popped:1.4+i%7*.35,aim:(i%5-2)*.12}),rides), across=share(60,i=>thumb(one,i,{popped:1.4+i%7*.35,aim:(i%5-2)*.12,turn:1}),rides);
  assert.ok(straight>.75,'straight '+straight);assert.ok(across>.7,'across '+across);
});
test('and hops to the next one more often than not',()=>{const k=share(60,i=>thumb(two,i,{popped:2+i%4*.4,then:1}),r=>r.rode>1&&!r.fell);assert.ok(k>.6,'across to the next '+k);});
test('It is still earned: hands off you come off a long rail, and beside it you miss it',()=>{
  const c=plainSlope(6,[bar(100,0,30)]);assert.ok(share(20,i=>thumb(c,i,{late:9}),rides)<.4);
  const r=thumb(one,4,{aim:.8});assert.equal(r.rode,0);assert.ok(Math.abs(r.p.x-.8)<.05,'nobody moved you over');
});
test('Riding into the end of a low rail trips you, a tall one takes you down',()=>{
  const into=h=>{const c=plainSlope(6,[bar(100,0,9,h)]), p=Object.assign(spawn(c,96,0),{own:true,going:true,level:'advanced',v:7});for(let i=0;i<150;i++){p.move=p.gas=0;advance(p,c,DT);}return p;};
  const low=into(.4), tall=into(.9);assert.equal(low.stats.falls,0);assert.ok(low.v<5.5&&low.s>100,'slower, and past it');assert.equal(tall.stats.falls,1);
});
