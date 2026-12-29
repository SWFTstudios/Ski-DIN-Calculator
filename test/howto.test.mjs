import test from 'node:test';
import assert from 'node:assert/strict';
import academy from '../public/academy.js';
import setups from '../public/setups.js';
import {spawn,advance,release,loadPad,pop} from '../public/freeride.js';
import {makeCourse} from '../public/course.js';
const {words}=academy, HZ=1/60;
import howto from '../public/howto.js';
import TRICKS from '../public/tricks.js';
import {RUNS} from '../public/course.js';
import {dial} from '../public/rider.js';
import {moveOf} from '../public/trickmoves.js';
import {rideMove,balance} from '../public/movelist.js';
const spotOf=(c,q)=>{const f=q.name&&c.features.find(f=>f.name===q.name);assert.ok(!q.name||f,q.name);return f;};
test('Every trick says how to do it in the game, in every way of playing, and has somewhere to practise',()=>{
  const n=setups.SETUPS.names(setups.SETUPS.forKeys());
  for(const t of TRICKS.all)for(const c of [words('touch'),words('touch',{},true),words('keys',n),words('pad',setups.SETUPS.names(setups.SETUPS.forPad(setups.SETUPS.identify({id:'DualSense Wireless Controller (Vendor: 054c Product: 0ce6)',mapping:'standard',axes:[0,0,0,0],buttons:Array(18).fill({value:0})}))))]){
    const rows=howto.steps(t,c,dial(t.sport==='board')), q=howto.spot(t);
    if(t.motion.kind==='skin'){assert.equal(q,null);continue;}
    assert.ok(rows.length,t.id);spotOf(makeCourseOnce(q.run),q);assert.ok(howto.care(t));
    for(const r of rows){assert.ok(!/undefined|null|NaN/.test(r.text),t.id+': '+r.text);for(const [a,s] of r.do)assert.ok(c.chip(a,s).key||c.chip(a,s).pad,t.id+' '+a);}
    if(t.motion.grab)assert.ok(rows.some(r=>r.part==='Grab'),t.id+' has no way to grab '+t.motion.grab);
  }
});
// The riders here have Tricks on Guided, which is how the lab always rides (dropAt's `lab` in world.js).
// A key is all the way or nothing: two together lean into the corner, and Q and E are a set angle.
const onKeys=(g,keys)=>keys&&g.x&&g.y?{...g,...Math.abs(g.x)>Math.abs(g.y)?{x:Math.sign(g.x),y:Math.sign(g.y)}:{x:Math.sign(g.x)*.55,y:Math.sign(g.y)*.83}}:g;
const callOf=t=>rideMove(moveOf(t,howto.plan(t,dial(t.sport==='board')))).p.feat?.name;
const made={};function makeCourseOnce(run){return made[run]??=makeCourse(RUNS[run]);}
// The stick on the way in: held out already for a flip, or rolled round the edge for a cork, misty, flatspin or double.
const AT={up:0,left:90,down:180,right:270};
function aim(p,g,u){
  if(!g.roll){p.gas=u<.4&&!g.x?g.y:0;p.move=0;return;}
  let a=AT[g.roll.from],b=AT[g.roll.to];if(g.roll.round)b=a+(g.roll.to==='left'?-330:330);else if(b-a>180)b-=360;else if(a-b>180)b+=360;
  const slow=g.roll.round?.4:.16, k=Math.max(0,Math.min(1,(slow+.04-u)/slow)), r=(a+(b-a)*k)*Math.PI/180, on=u<slow+.2;p.move=on?Math.sin(r):0;p.gas=on?Math.cos(r):0;
}
for(const keys of [false,true])test(`The practice spots suit their tricks: the listed ${keys?'keys':'inputs'} land the listed rotation there`,()=>{
  const bad=[];let n=0;
  for(const t of TRICKS.all.filter(t=>t.motion.kind==='jump')){
    const board=t.sport==='board', q=howto.spot(t), c=makeCourseOnce(q.run), f=spotOf(c,q), g=onKeys(howto.plan(t,dial(board)),keys), want=t.motion;
    const p=Object.assign(spawn(c,f.s-q.back,f.x),{own:true,v:q.v,going:true,level:'intermediate',board});p.grade=c.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);p.heading=p.yaw=q.sw?Math.PI:0;
    let held=false,yaw=0,pitch=0,flew=false,grab='';
    for(let i=0;i<60*12;i++){
      const air=p.surface==='air';
      if(!air&&!flew){p.gas=p.v<15.5&&q.run==='laps'?.0:0;if(p.lipIn!==null&&p.lipIn<.5&&!held){loadPad(p,0,0,c);held=true;}if(held&&p.popNow){release(p,c);held=false;}aim(p,g,p.lipIn??9);}
      if(air&&p.s>f.s){flew=true;yaw=Math.abs(p.yaw-p.startYaw)*180/Math.PI;pitch=Math.abs(p.pitch)*180/Math.PI;
        const go=!(g.roll&&!g.roll.round)&&!g.brief&&g.flip&&pitch<g.flip-(p.flip?70:0)||g.spin&&yaw<g.spin-(g.flip?75:40);if(!go)p.move=p.gas=0;else if(g.roll||!g.x&&g.y)aim(p,g,-p.airTime);else{const over=g.flip&&g.spin>=360&&pitch>g.flip-90;p.move=over?Math.sign(g.x):g.x;p.gas=over?0:g.y;}
        if(g.grab&&g.grab.sector>=0&&p.airTime>.15&&p.left>.3){const a=g.grab.sector*Math.PI/4;loadPad(p,Math.sin(a),Math.cos(a),c,g.grab.twice);held=true;}else if(g.grab&&g.grab.sector<0&&p.airTime>.15&&p.left>.3){loadPad(p,0,0,c,g.grab.twice);held=true;}else if(held&&p.left<=.3){release(p,c);held=false;}
        if(p.grabbed)grab=p.grabbed;}
      advance(p,c,HZ,board,false);if(flew&&p.surface!=='air')break;
    }
    const call=callOf(t);if(!howto.landed(t,call,p.feat))bad.push(`the lab doesn't count ${t.id}: wanted ${call}, landed ${p.feat?.name}`);
    n++;const y=Math.round(yaw/180)*180, fl=Math.round(pitch/360)*360;
    const kind=!want.spin?null:want.cork?(want.cork>0?/cork/:/bio/):!want.flip?null:want.over?(want.sw?/flatspin|underflip/:/flatspin/):want.flip>0?/misty/:want.flip<-360?/double cork/:/rodeo/, total=g.spin+g.flip, got=+(p.msg.match(/(\d+)°/)?.[1]||0);
    if(process.env.SAY&&(kind||g.flip))console.log(t.id,total,'=>',p.msg);
    if(p.stats.falls||kind&&(!kind.test(p.msg)||got!==total)||(!g.flip&&y!==g.spin)||(g.flip&&fl!==g.flip)||(want.grab&&g.grab.sector>=0&&!grab))bad.push(`${t.id} got ${y}/${fl} air ${p.stats.air.toFixed(1)} falls ${p.stats.falls} ${p.msg}`);
  }
  if(process.env.SAY)console.log(n,'jump tricks,',bad.length,'not landed\n',bad.join('\n '));
  assert.deepEqual(bad,[]);
});
test('The lab counts the trick you came for, and not another one',()=>{
  const by=id=>TRICKS.all.find(t=>t.id===id), ok=(id,name)=>howto.landed(by(id),callOf(by(id)),{name});
  assert.ok(ok('360safety','Left 360° · Safety'));assert.ok(ok('360safety','Tail butter · Left 360° · Tweaked Safety'));
  for(const name of ['Left 360°','Right 360° · Safety','Left 180° · Safety','Left cork 360° · Safety'])assert.ok(!ok('360safety',name),name);
  assert.ok(ok('720','Left 720°'),'a grab the trick is not named after is your own choice');
  assert.ok(!ok('sw360','Left 360°'));assert.ok(ok('swap','Railslide · Front swap · Right 90° off'));assert.ok(!ok('swap','Railslide · Right 90° off'));assert.ok(ok('270out','Railslide · Left 270° off · Mute'));assert.ok(!ok('270out','Railslide · Left 90° off'));
  for(const t of TRICKS.all.filter(howto.judged)){const m=moveOf(t,howto.plan(t,dial(t.sport==='board')));if(m)assert.ok(howto.landed(t,callOf(t),{name:callOf(t)}),t.id);}
});
test('Slides with the rail on one side, and slides on one end of the board, can be done at their practice rail with the listed controls',()=>{
  const bad=[], list=TRICKS.all.filter(t=>t.motion.stand||t.motion.side&&t.motion.kind==='rail');assert.ok(list.length>28);
  for(const t of list){
    const m=t.motion, board=t.sport==='board', stand=m.stand||[0], q=howto.spot(t), c=makeCourseOnce(q.run), f=spotOf(c,q), side=Math.sign(m.in);
    const p=Object.assign(spawn(c,f.s-q.back,f.x+(q.x||0)),{own:true,v:q.v,going:true,level:'intermediate',board});p.grade=c.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);p.heading=0;p.yaw=p.turn=q.turn||0;
    const alone=!!m.out&&!howto.steps(t,words('touch'),dial(board)).at(-1).do.length;let low=false,sat=0,swapped=0,back=false,out=0,done=false;const go=board?.5:.3;
    for(let i=0;i<60*10&&!done;i++){
      const left=(f.s+f.on-p.s)/Math.max(1,p.v), end=(f.s+f.off-p.s)/Math.max(1,p.v), time=i*HZ;p.move=p.gas=0;
      if(p.surface==='snow'){if(sat)done=true;else{if(left<go+.45&&!low){loadPad(p,0,0,c);low=true;}if(left<go&&low===true){release(p,c);if(p.surface==='snow')pop(p,c);low='up';}}}
      if(p.surface==='air'&&!sat)p.move=side;
      if(p.rail){
        sat||=time;back||=swapped&&time-swapped>.15;const on=time-sat, turn=m.swap||0;
        if(turn&&!swapped&&on>.95){pop(p,c);swapped=time;}
        const n=turn?swapped?1:0:on<1.05?0:1, w=stand[Math.min(n,stand.length-1)];
        if(!alone&&!out&&end<.25&&(!turn||swapped)){pop(p,c);out=time;}
        p.move=balance(p);p.gas=on>.05&&!(alone&&end<.3)&&!(turn&&n&&stand.length<2)?w:0;
      }else if(p.surface==='air'&&sat){const turn=out?m.out:swapped&&!back?m.swap:0;p.move=(Math.abs(turn)>90?Math.abs(p.yaw-p.startYaw)<Math.abs(turn)*.8*Math.PI/180:time-(out||swapped)<.15)?Math.sign(turn):0;}
      advance(p,c,HZ,board,false);
    }
    const call=callOf(t);if(process.env.SAY)console.log(t.id,'|',call,'|',p.feat?.name,'| falls',p.stats.falls);
    if(p.stats.falls||!howto.landed(t,call,p.feat))bad.push(`${t.id}: wanted ${call}, landed ${p.feat?.name}, falls ${p.stats.falls}`);
  }
  assert.deepEqual(bad,[]);
});
