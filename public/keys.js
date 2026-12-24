/* Keyboard riding. Turns held keys into the same signals the two touch pads send, so both share one set of physics.
   WASD is the body. The arrows are the grab hand in the air, and look around the rest of the time. */
const KEYS={
  play:new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']),
  act:{Digit1:'eye',Digit2:'near',Digit3:'mid',Digit4:'far',KeyC:'camera',KeyB:'boots',KeyF:'bindings',KeyR:'restart',KeyP:'pause',Escape:'pause',KeyH:'help',Slash:'help'},
  views:{eye:'First person',near:'Near',mid:'Middle',far:'Far'},
  // The bar at the bottom of the screen, by what you are doing.
  hints(state,board){
    const kit=board?'board':'skis';
    return {
      snow:[['W','Push, tuck'],['A D','Carve'],['S','Brake'],['Space','Pop'],['← ↑ ↓ →','Look'],['C','Camera'],['H','All keys']],
      stopped:[['W','Push off'],['B','Boots'],['F',board?'Unstrap':'Step out of skis'],['← ↑ ↓ →','Look'],['C','Camera'],['H','All keys']],
      air:[['A D','Spin'],['W S','Front, back flip'],['Q E','Rodeo'],['← ↑ ↓ →','Grab'],['Shift','Tweak it']],
      rail:[['A D','Balance'],['Shift','Gently'],['W S','Press'],['Space','Pop off']],
      foot:[['W A S D','Walk'],['Shift','Run'],['← ↑ ↓ →','Look'],['B','Boots'],['F','Back into your '+kit]]
    }[state];
  },
  table:board=>[
    ['On the snow',[['W','Push off, then tuck'],['A / D','Carve left / right'],['S','Brake'],['Shift','Hold for gentler edges'],['Space','Pop. Best right at the lip']]],
    ['In the air',[['A / D','Spin left / right'],['W / S','Front flip / backflip'],['S + A / D','Cork'],['W + A / D','Bio'],['Q / E','Rodeo left / right. Add W for a misty'],['Q / E, then A / D','Keep turning for a 720 or 900. Spin first for a flatspin'],['Arrows','Grab. Hold two for the corners'],['Shift, or tap twice','The bigger version of that grab'],['Space, held','No-hands grab: '+(board?'shifty':'spread eagle')]]],
    ['On rails and boxes',[['A / D','Keep your balance'],['W / S','Press the nose / tail'],['Space','Pop off']]],
    ['Standing still',[['B','Buckle or loosen your boots'],['F',board?'Unstrap, or strap back in':'Step out of your skis, or click back in'],['WASD','Walk, once you are out. Shift runs']]],
    ['Camera',[['1 2 3 4','First person, near, middle, far'],['C','Next camera'],['Arrows, or drag','Look around']]],
    ['Ride',[['P or Esc','Pause'],['R','Back to the top'],['H','This list']]]
  ]
};
function makeKeys(act){
  const down=new Map(), CHORD=.045, EARLY=.35;
  let clock=0, x=0, y=0, driving=false, popped=false, hand=false, grab=null, want=null, wantAt=0, airAt=0, wasAir=false, looking=false;
  const on=c=>down.has(c), axis=(a,b)=>+on(a)-+on(b), shift=()=>on('ShiftLeft')||on('ShiftRight');
  const ramp=(v,to,dt)=>{const most=(Math.abs(to)>Math.abs(v)&&to*v>=0?7:14)*dt;return v+Math.max(-most,Math.min(most,to-v));};
  function clear(){down.clear();x=y=0;driving=popped=hand=looking=false;grab=want=null;}
  return {
    clear, held:on,
    press(code){if(on(code))return;down.set(code,clock);if(code==='Space')popped=true;},
    lift(code){down.delete(code);},
    step(dt,p){
      if(!(dt>0))return; // the first frame after a pause can arrive a hair before its own start time
      clock+=dt;
      const air=p.surface==='air', foot=!!p.foot, hard=shift();
      if(air&&!wasAir)airAt=clock;wasAir=air;
      /* body */
      let tx=axis('KeyD','KeyA'), ty=axis('KeyW','KeyS');
      const off=axis('KeyE','KeyQ');
      if(air&&off){tx=off*.55;ty=ty>0?.83:-.83;}
      if(!air&&!foot&&hard){tx*=.4;}
      if(air||foot){x=tx;y=ty;}else{x=ramp(x,tx,dt);y=ramp(y,ty,dt);}
      p.run=hard;
      const moving=!!(x||y||tx||ty);
      if(moving||driving)act.drive(-x,y);
      driving=moving;
      /* hand: an arrow held since well before takeoff was for looking, not grabbing */
      const live=c=>on(c)&&(!air||down.get(c)>=airAt-EARLY);
      const ax=+live('ArrowRight')-+live('ArrowLeft'), ay=+live('ArrowUp')-+live('ArrowDown');
      const next=air&&(ax||ay)?ax+','+ay:null;
      if(next!==want){want=next;wantAt=clock;} // two arrows rarely land in the same instant
      const before=grab;
      if(!want)grab=null;else if(clock-wantAt>=CHORD)grab=want;
      if(before&&!grab){act.release();hand=false;}
      if(grab){const [gx,gy]=grab.split(',').map(Number),n=Math.hypot(gx,gy);act.load(gx/n,gy/n,hard);hand=true;}
      else if(popped){if(hand)act.release();act.load(0,0,hard);hand=true;}
      else if(hand&&on('Space')){if(air)act.load(0,0,hard);}
      else if(hand){act.release();hand=false;}
      popped=false;
      /* eyes */
      const lx=air?0:ax, ly=air?0:ay;
      if(lx||ly||looking)act.look(lx,ly);
      looking=!!(lx||ly);
    }
  };
}
if(typeof module!=='undefined')module.exports={KEYS,makeKeys};
