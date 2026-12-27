/* Keyboard and controller riding. Turns held keys, and sticks, into the same signals the two touch pads send, so both share one set of physics.
   WASD is the body. The arrows are the grab hand: riding, one press pops and grabs. Space is the pop pad: hold to crouch, lift to pop. Standing still or walking, they look around.
   Which real key or button does what comes from setups.js. In here they go by the names of the standard keyboard. */
const setupsOf=()=>typeof SETUPS==='undefined'?require('./setups.js').SETUPS:SETUPS;
const plainKeys=()=>setupsOf().names(setupsOf().forKeys());
const KEYS={
  views:{eye:'First person',near:'Near',mid:'Middle',far:'Far',action:'Action cam'},
  // The bar at the bottom of the screen, by what you are doing. `n` holds the names of your own keys or buttons, from SETUPS.names.
  hints(state,board,n=plainKeys()){
    const kit=board?'board':'skis', turn=n.pair('left','right',' '), lean=n.pair('push','brake',' '), all=[n.help,n.keys?'All keys':'All controls'], look=n.one?[]:[[n.look,'Look']];
    return ({
      snow:[[n.push,'Push, tuck'],[turn,'Carve'],[n.brake,'Stop, tap to check speed'],[n.pop,'Hold to crouch, lift to pop'],[n.pop+' + '+lean,'Nose / tail press, '+turn+' to butter'],...n.one?[]:[[n.jump,'Pop and grab']],[n.camera,'Camera'],all],
      stopped:[[n.push,'Push off'],[n.boots,'Boots'],[n.bindings,board?'Unstrap':'Step out of skis'],[n.rodeoL,'Sit'],...look,[n.camera,'Camera'],all],
      air:[[turn,'Spin'],[lean,'Front, back flip'],[n.pair('rodeoL','rodeoR',' '),'Rodeo'],[n.grab,'Grab, hold it to tweak'],[n.tweak,'Bigger grab']],
      land:[[n.brake,n.keys?'Hold to land in a tail press':'Half way: land in a tail press'],[n.push,n.keys?'Hold to land in a nose press':'Half way: land in a nose press'],[n.grab,'Grab']],
      tail:[[n.brake,n.keys?'Tap to stay up':'Lean back to stay up'],[n.push,'Pull back if you tip too far'],[turn,'Butter'],[n.pop,'Pop out of it']],
      nose:[[n.push,n.keys?'Tap to stay up':'Lean forward to stay up'],[n.brake,'Pull back if you tip too far'],[turn,'Butter'],[n.pop,'Pop out of it']],
      rail:[[turn,'Balance'],[n.keys?n.tweak:'','Gently'],[lean,'Nose / tail press'],[n.pop+' + '+lean,'Press, '+turn+' to butter'],[n.pop,'Lift to pop'],...n.one?[]:[[n.jump,'Pop off and grab']]],
      foot:[[n.body,'Walk'],[n.tweak,'Run'],[n.rodeoR,'Jump'],[n.rodeoL,'Sit'],[n.tail,'Crawl'],[n.nose,'Change your hold, or hands in pockets'],...look,[n.pop,'Pick up or put down your '+kit],[n.boots,'Boots'],[n.bindings,'Back into your '+kit]]
    }[state]).filter(([k])=>k);
  },
  table(board,n=plainKeys()){
    const turn=n.pair('left','right'), lean=n.pair('push','brake'), rodeo=n.pair('rodeoL','rodeoR'), both=(a,b)=>a&&b?a+' + '+b:'';
    const cams=['eye','near','mid','far'].map(a=>n[a]).filter(Boolean).join(' ');
    return [
    ['On the snow',[[n.push,'Push off, then tuck'],[turn,'Carve left / right'],[n.brake,(n.keys?'Hold for a '+(board?'hard stop':'hockey stop, or a pizza when you are slow'):'Pull all the way for a '+(board?'hard stop':'hockey stop')+', half way for a slow '+(board?'heel slide':'pizza'))+'. Tap for a speed check'],[n.keys&&both(n.tweak,n.brake),board?'Slide on your heels to a slow stop':'Slow pizza stop'],[n.pop,'Hold to crouch, lift to pop. A quick tap works too. Nothing pops until you let go'],[both(n.pop,n.brake),'Tail press. Add '+turn+' to butter around, up to a full 360'],[both(n.pop,n.push),'Nose press. Push after you press pop, or you just stay in your tuck'],['In a press','Keep the dot in the green. '+(n.keys?'Tap the key you lean with to stay up, tap the other one if you tip too far. Let go to settle':'A bit past half way holds it')+'. Steeper snow is harder. Too far and you dig in'],[n.pair('nose','tail'),'Nose / tail press without the crouch. Let go to settle'],[n.keys&&n.tweak,'Hold for gentler edges'],[!n.one&&n.jump,n.jump!==n.grab?'Pop, then grab. You can click in the crouch already':'Pop and grab in one press. Before a jump, it waits for the lip']]],
    ['In the air',[[turn,'Spin left / right'],[lean,'Front flip / backflip. Already holding it as you pop? It goes straight off the lip'],[both(n.brake,turn),'Cork'],[both(n.push,turn),'Bio'],[rodeo,'Rodeo left / right. Add '+n.push+' for a misty'],[rodeo&&rodeo+', then '+turn,'Keep turning for a 720 or 900. Spin first for a flatspin'],['Swing '+n.body+' round','Stick moves, as you pop or just after. Back then side: cork. Forward then side: misty. Side then back: flatspin. Side then forward: underflip. All the way round: a double'],[lean,(n.keys?'Press and hold':'Lean a little')+' just before you land, and you land in a nose or tail press'],[n.grab,n.one?'Grab. Your spin carries on by itself while you hold it':'Grab. Two directions at once reach the corners'],[n.grab&&n.grab+', keep holding','Tweak it: poke it out for extra points. '+(n.keys?'Let go':'Ease off')+' to bring it back'],[(n.tweak?n.tweak+', or ':'')+'tap twice','The bigger version of that grab'],[n.pop&&n.pop+', held','No-hands grab: '+(board?'shifty':'spread eagle')]]],
    ['On rails and boxes',[[turn,'Keep your balance'],[lean,'Press the nose / tail'],[both(n.pop,lean),'Press and use '+turn+' to butter. Your hips keep the balance'],['Lift '+both(n.pop,turn),'Pop and turn. With assists, swap mid-rail or spin out near the end'],['Hold '+turn+', then '+n.pop,'Hop off to that side, or onto the next rail'],['Pretzel','Reverse the last turn for a 270 out'],['K-Fed','On skis, front swap through downhill, then reverse for a 270 out'],[!n.one&&n.jump,'Pop off into a grab']]],
    ['Standing still',[[n.boots,'Buckle or loosen your boots'],[n.bindings,board?'Unstrap, or strap back in':'Step out of your skis, or click back in'],[n.body,'Walk, once you are out.'+(n.tweak?' '+n.tweak+' runs':'')],[n.pop,'On foot: pick up your '+(board?'board':'skis')+' and carry '+(board?'it':'them')+', or put '+(board?'it':'them')+' down'],[n.rodeoL,'Sit down in the snow, or get up'],[n.rodeoR,'On foot: jump. Running, it is a long leap'],['Walk into a rail or a wall','On foot: climb over it, or up it. Run at a rail and you vault it'],[n.tail,'On foot: crawl, or stand up'],[n.nose,'On foot: carry your '+(board?'board':'skis')+' another way: '+(board?'under either arm, low, or behind your back':'on either shoulder, low in one hand, or against your chest')+'. With empty hands, into your pockets'],['Walk up to a high bar or a tight gap','On foot: you duck under it, or turn your shoulder and slip through'],[!n.one&&n.look,'Look around']]],
    ['Camera',[[cams,'First person, near, middle, far'],[n.action,'Action cam: GoPro, DJI and Insta360 lenses and mounts'],[n.lens,'Action cam settings'],[n.camera,'Next camera'],...n.keys?[['Right mouse','Hold to crouch, release to pop. Drag to grab.'],['Drag','Look around']]:[]]],
    ['Ride',[[n.keys?(n.pause?n.pause+' or ':'')+'Esc':n.pause,'Pause'],[n.spot,'Marker. Tap to set it, tap again to go back to it at the same speed, hold to move it'],[n.restart,'Back to the top'],[n.record,'Start or stop recording your line'],[n.hand,'Camera pole to your other hand'],[n.sound,'Slope sounds on or off'],[n.help,'This list']]]
    ].map(([h,rows])=>[h,rows.filter(([k])=>k)]).filter(([,rows])=>rows.length);
  }
};
const LEANT=.74, EASED=.12; // how far a held key leans you in a press, and where the opposite one takes you
/* How fast a held key brings on a turn: how quickly it starts and settles, per second. Null is straight there in a seventh of a second.
   The turn starts gently, so a tap is a small correction and a hold is a full carve. */
const KEYFEEL={soft:9,normal:14,quick:null};
function makeKeys(act){
  const down=new Map(), CHORD=.045, LIP=.24, SOON=.3, ARROWS=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const tapped=new Set(), glance=new Set(); // glance: arrows pressed while standing: they look around, and never turn into a grab
  let clock=0, x=0, y=0, driving=false, popped=false, snap=false, hand=false, grab=null, want=null, wantAt=0, looking=false, fresh=false, plan=null;
  const on=c=>down.has(c), axis=(a,b)=>+on(a)-+on(b), shift=()=>on('ShiftLeft')||on('ShiftRight');
  const ramp=(v,to,dt)=>{const most=(Math.abs(to)>Math.abs(v)&&to*v>=0?7:14)*dt;return v+Math.max(-most,Math.min(most,to-v));};
  // Two soft steps, one after the other: no jolt as a turn starts, and none as it settles. Letting go, or turning back, is quicker than going in.
  function curve(v,to,k,dt){
    const g=1-Math.exp(-k*(Math.abs(to)>Math.abs(v)&&to*v>=0?1:1.6)*dt);ease+=(to-ease)*g;const n=v+(ease-v)*g;
    if(Math.abs(to-n)<.004&&Math.abs(to-ease)<.004)return ease=to;return n;
  }
  const asked=new Set(); // Q, E, X and Z on foot, or Q standing still: sit, hop, crawl, change hold
  let tapAt=null; // when the pop key went down on foot. A quick tap picks up or puts down
  let ease=0, turning='normal'; // ease: the first half of a gentle turn, see KEYFEEL
  let body=null, one=false, latch=null, armed=false; // body: a stick instead of keys. one: one-handed play
  const lent=new Set(); // directions the steering hand is grabbing with
  function press(code,again=false){if(on(code))return;down.set(code,clock);if(code==='Space')popped=armed=true;if((code==='KeyQ'||code==='KeyE'||code==='KeyX'||code==='KeyZ')&&!again)asked.add(code);if(ARROWS.includes(code)&&!again){fresh=true;tapped.add(code);}}
  const lift=code=>{down.delete(code);glance.delete(code);};
  function clear(){down.clear();lent.clear();body=latch=null;armed=false;x=y=ease=0;driving=popped=snap=hand=looking=fresh=false;grab=want=plan=null;glance.clear();tapped.clear();asked.clear();}
  return {
    clear, held:on,
    press:code=>press(code), swing:code=>press(code,true), lift, tilt(x,y){body=[x,y];}, oneHand(v){one=!!v;}, feel(v){turning=Object.hasOwn(KEYFEEL,v)?v:'normal';},
    step(dt,p){
      if(!(dt>0))return; // the first frame after a pause can arrive a hair before its own start time
      clock+=dt;
      const air=p.surface==='air', foot=!!p.foot, hard=shift();
      
      /* body */
      let tx=body?body[0]:axis('KeyD','KeyA'), ty=body?body[1]:axis('KeyW','KeyS');
      /* One-handed: while pop is held in the air the steering picks the grab, and the body keeps doing what it was doing.
         Pop still held from the snow only counts once the steering has been let go, so a tuck at the lip is not a nose grab. */
      if(one){
        const push=Math.hypot(tx,ty), had=lent.size>0;
        if(!air&&!foot)armed=false;else if(push<.2)armed=true;
        const lend=on('Space')&&armed&&(air||foot), way=lend&&push>(had?.35:.5)?Math.atan2(tx,ty):null, c=way===null?0:Math.cos(way), s=way===null?0:Math.sin(way);
        for(const [code,want] of [['ArrowUp',c>.39],['ArrowDown',c<-.39],['ArrowRight',s>.39],['ArrowLeft',s<-.39]]){
          if(want&&!lent.has(code)&&!on(code)){press(code,had);lent.add(code);}else if(!want&&lent.delete(code))lift(code);
        }
        if(lend){latch||=foot?[0,0]:[x,y];[tx,ty]=latch;}else latch=null;
      }
      const off=axis('KeyE','KeyQ');
      if(air&&off){tx=off*.55;ty=ty>0?.83:-.83;}
      /* A key is all or nothing, but a press needs a feel. So in a press the key you lean with slides you a little past the sweet spot, letting
         go eases you back, and the opposite key pulls you back faster (hold it and the press ends), which is how tapping keeps you balanced. Shift leans right out.
         Pressed just before the snow, W or S leans only enough to land in a press. Held since before the jump, it still brakes. */
      const pressed=!body&&p.way&&!air&&!foot;
      if(pressed&&(on('KeyW')||on('KeyS'))){const push=ty*p.way;ty=p.way*(push>0?hard?.95:LEANT:EASED);}
      else if(!body&&air&&p.left<.5&&p.airTime>.15&&(hard||p.dipFree&&!p.plain&&Math.abs(p.flip)<3))ty*=.62;
      else if(!air&&!foot&&hard&&!body){tx*=.3;if(ty<0)ty=-.65;}
      if(air||foot||body){x=tx;y=ty;}
      else if(pressed){x=ramp(x,tx,dt);const rate=ty?ty*p.way<=EASED?y*p.way>.27?3:.1:2:tx?6:1.1;y+=Math.max(-rate*dt,Math.min(rate*dt,ty-y));}
      else{const k=p.surface==='snow'?KEYFEEL[turning]:null;x=k?curve(x,tx,k,dt):ramp(x,tx,dt);y=ramp(y,ty,dt);}
      if(x!==0&&(air||foot||body||pressed||p.surface!=='snow'))ease=x;
      p.run=hard;
      p.pressure=foot?0:axis('KeyZ','KeyX');
      const moving=!!(x||y||tx||ty);
      // A gentle turn also grows from small to full, so a quick tap only trims your line.
      const turn=!air&&!foot&&!body&&!pressed&&p.surface==='snow'&&KEYFEEL[turning]?x*Math.abs(x)**.7:x;
      if(moving||driving)act.drive(-turn,y);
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
      if(foot&&!p.fix){if(asked.has('KeyE'))act.hop?.();else if(asked.has('KeyX'))act.crawl?.();else if(asked.has('KeyZ'))act.regrip?.();}
      if(asked.has('KeyQ')&&!p.fix&&(foot||p.surface==='snow'&&p.v<1.2))act.sit?.();
      asked.clear();
      if(foot&&popped)tapAt=clock;
      if(!foot||clock-tapAt>.3)tapAt=null;else if(tapAt!==null&&!on('Space')){tapAt=null;act.haul?.();}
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
if(typeof module!=='undefined')module.exports={KEYS,KEYFEEL,makeKeys,thumbAxes};
