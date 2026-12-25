/* Keyboard riding. Turns held keys into the same signals the two touch pads send, so both share one set of physics.
   WASD is the body. The arrows are the grab hand: riding, one press pops and grabs. Space is the pop pad: hold to crouch, lift to pop. Standing still or walking, they look around. */
const KEYS={
  play:new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyZ','KeyX','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']),
  act:{Digit1:'eye',Digit2:'near',Digit3:'mid',Digit4:'far',Digit5:'action',KeyV:'lens',KeyC:'camera',KeyB:'boots',KeyF:'bindings',KeyR:'restart',KeyL:'record',KeyM:'sound',KeyP:'pause',Escape:'pause',KeyH:'help',Slash:'help'},
  views:{eye:'First person',near:'Near',mid:'Middle',far:'Far',action:'Action cam'},
  // The bar at the bottom of the screen, by what you are doing.
  hints(state,board){
    const kit=board?'board':'skis';
    return {
      snow:[['W','Push, tuck'],['A D','Carve'],['S','Stop, tap to check speed'],['Space','Hold to crouch, lift to pop'],['Space + W S','Nose / tail press, A D to butter'],['← ↑ ↓ →','Pop and grab'],['C','Camera'],['H','All keys']],
      stopped:[['W','Push off'],['B','Boots'],['F',board?'Unstrap':'Step out of skis'],['← ↑ ↓ →','Look'],['C','Camera'],['H','All keys']],
      air:[['A D','Spin'],['W S','Front, back flip'],['Q E','Rodeo'],['← ↑ ↓ →','Grab'],['Shift','Tweak it']],
      rail:[['A D','Balance'],['Shift','Gently'],['W S','Nose / tail press'],['Space + W S','Press, A D to butter'],['Space','Lift to pop'],['← ↑ ↓ →','Pop off and grab']],
      foot:[['W A S D','Walk'],['Shift','Run'],['← ↑ ↓ →','Look'],['B','Boots'],['F','Back into your '+kit]]
    }[state];
  },
  table:board=>[
    ['On the snow',[['W','Push off, then tuck'],['A / D','Carve left / right'],['S','Hold for a '+(board?'hard stop':'hockey stop, or a pizza when you are slow')+'. Tap for a speed check'],['Shift + S',board?'Slide on your heels to a slow stop':'Slow pizza stop'],['Space','Hold to crouch, lift to pop. A quick tap works too. Held to the lip of a jump, it pops there'],['Space + S','Tail press. Add A or D to butter around, up to a full 360'],['Space + W','Nose press. Press W after Space, or you just stay in your tuck'],['Z / X','Nose / tail press without the crouch. Let go to settle'],['Shift','Hold for gentler edges'],['Arrows','Pop and grab in one press. Before a jump, it waits for the lip']]],
    ['In the air',[['A / D','Spin left / right'],['W / S','Front flip / backflip'],['S + A / D','Cork'],['W + A / D','Bio'],['Q / E','Rodeo left / right. Add W for a misty'],['Q / E, then A / D','Keep turning for a 720 or 900. Spin first for a flatspin'],['Arrows','Grab. Hold two for the corners'],['Shift, or tap twice','The bigger version of that grab'],['Space, held','No-hands grab: '+(board?'shifty':'spread eagle')]]],
    ['On rails and boxes',[['A / D','Keep your balance'],['W / S','Press the nose / tail'],['Space + W / S','Press and use A / D to butter. Your hips keep the balance'],['Lift Space + A / D','Pop and turn. With assists, swap mid-rail or spin out near the end'],['Pretzel','Reverse the last turn for a 270 out'],['K-Fed','On skis, front swap through downhill, then reverse for a 270 out'],['Arrows','Pop off into a grab']]],
    ['Standing still',[['B','Buckle or loosen your boots'],['F',board?'Unstrap, or strap back in':'Step out of your skis, or click back in'],['WASD','Walk, once you are out. Shift runs']]],
    ['Camera',[['1 2 3 4','First person, near, middle, far'],['5','Action cam: GoPro, DJI and Insta360 lenses and mounts'],['V','Action cam settings'],['C','Next camera'],['Right mouse','Hold to crouch, release to pop. Drag to grab.'],['Drag','Look around'],['Arrows','Look around while standing or walking']]],
    ['Ride',[['P or Esc','Pause'],['R','Back to the top'],['L','Start or stop recording your line'],['M','Slope sounds on or off'],['H','This list']]]
  ]
};
function makeKeys(act){
  const down=new Map(), CHORD=.045, LIP=.24, SOON=.3, ARROWS=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const tapped=new Set(), glance=new Set(); // glance: arrows pressed while standing: they look around, and never turn into a grab
  let clock=0, x=0, y=0, driving=false, popped=false, snap=false, hand=false, grab=null, want=null, wantAt=0, looking=false, fresh=false, plan=null;
  const on=c=>down.has(c), axis=(a,b)=>+on(a)-+on(b), shift=()=>on('ShiftLeft')||on('ShiftRight');
  const ramp=(v,to,dt)=>{const most=(Math.abs(to)>Math.abs(v)&&to*v>=0?7:14)*dt;return v+Math.max(-most,Math.min(most,to-v));};
  function clear(){down.clear();x=y=0;driving=popped=snap=hand=looking=fresh=false;grab=want=plan=null;glance.clear();tapped.clear();}
  return {
    clear, held:on,
    press(code){if(on(code))return;down.set(code,clock);if(code==='Space')popped=true;if(ARROWS.includes(code)){fresh=true;tapped.add(code);}},
    lift(code){down.delete(code);glance.delete(code);},
    step(dt,p){
      if(!(dt>0))return; // the first frame after a pause can arrive a hair before its own start time
      clock+=dt;
      const air=p.surface==='air', foot=!!p.foot, hard=shift();
      
      /* body */
      let tx=axis('KeyD','KeyA'), ty=axis('KeyW','KeyS');
      const off=axis('KeyE','KeyQ');
      if(air&&off){tx=off*.55;ty=ty>0?.83:-.83;}
      if(!air&&!foot&&hard){tx*=.3;if(ty<0)ty=-.65;}
      if(air||foot){x=tx;y=ty;}else{x=ramp(x,tx,dt);y=ramp(y,ty,dt);}
      p.run=hard;
      p.pressure=foot?0:axis('KeyZ','KeyX');
      const moving=!!(x||y||tx||ty);
      if(moving||driving)act.drive(-x,y);
      driving=moving;
      /* hand: one press of an arrow is the whole grab. It pops for you, right away or at the lip if a jump is coming, and
         a quick tap still gets a short grab. Space, timed by hand, pops higher. */
      const rail=!air&&!foot&&p.surface!=='snow', riding=!foot&&!p.fix&&!p.done&&(air||rail||p.v>1.5);
      if(fresh&&!riding)ARROWS.forEach(c=>on(c)&&glance.add(c));
      const pair=ok=>[+ok('ArrowRight')-+ok('ArrowLeft'),+ok('ArrowUp')-+ok('ArrowDown')];
      const [ax,ay]=pair(c=>(on(c)||tapped.has(c))&&!glance.has(c)), arrow=ax||ay?ax+','+ay:null;
      const lip=p.surface==='snow'&&p.lipIn!=null?p.lipIn:null;
      if(!riding)plan=null;
      else if(!air){
        if(arrow&&(fresh||!plan&&lip!==null))plan=arrow; // still held from the last grab: wait for a jump
        if(plan&&!p.windup&&(lip!==null?lip<=LIP:fresh))snap=true;
        else if(plan&&!arrow&&lip===null&&!p.windup&&!popped&&!snap)plan=null;
      }else if(fresh&&arrow)plan=arrow;else if(grab)plan=null;
      fresh=false;tapped.clear();
      const next=air?arrow||plan:null;
      if(next!==want){want=next;wantAt=clock;} // two arrows rarely land in the same instant
      const before=grab;
      if(!want)grab=null;else if(clock-wantAt>=CHORD)grab=want;
      if(before&&!grab){act.release();hand=false;}
      if(snap){if(!p.low){act.release();act.load(0,0,hard);}act.release();hand=popped=snap=false;} // an arrow is a whole tap, or lets go of the crouch Space is holding
      if(popped&&grab&&p.left<SOON)p.buffer=SOON; // still grabbing, but that press is for the snow
      if(grab){const [gx,gy]=grab.split(',').map(Number),n=Math.hypot(gx,gy);act.load(gx/n,gy/n,hard);hand=true;}
      else if(popped){act.release();act.load(0,0,hard);hand=true;}
      else if(hand&&on('Space')){if(air)act.load(0,0,hard);}
      else if(hand){act.release();hand=false;}
      popped=false;
      /* eyes */
      const [lx,ly]=air?[0,0]:pair(c=>glance.has(c));
      if(lx||ly||looking)act.look(lx,ly);
      looking=!!(lx||ly);
    }
  };
}
// Unit circle shared by mouse gestures and both pads. Remove drift near
// centre and ease in the first part of a carve for fine rail approaches.
function thumbAxes(dx,dy,radius,curve='normal'){
  const length=Math.hypot(dx,dy);
  if(length<=radius*.12)return [0,0];
  const u=Math.min(1,(length/radius-.12)/.88);
  const power=curve==='soft'?1.7:curve==='quick'?.76:1.16;
  const scale=u**power/length;
  const x=dx*scale,y=-dy*scale;
  return [Math.abs(dx)<.13*length?0:x,Math.abs(dy)<.13*length?0:y];
}
if(typeof module!=='undefined')module.exports={KEYS,makeKeys,thumbAxes};
