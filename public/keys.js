/* Keyboard and controller riding. Turns held keys, and sticks, into the same signals the two touch pads send, so both share one set of physics.
   WASD is the body. The arrows are the grab hand: riding, one press pops and grabs. Space is the pop pad: hold to crouch, lift to pop. Standing still or walking, they look around.
   Which real key or button does what comes from setups.js. In here they go by the names of the standard keyboard. */
const setupsOf=()=>typeof SETUPS==='undefined'?require('./setups.js').SETUPS:SETUPS;
const plainKeys=()=>setupsOf().names(setupsOf().forKeys());
const KEYS={
  views:{eye:'First person',near:'Near',mid:'Middle',far:'Far',action:'Action cam'},
  // The bar at the bottom of the screen, by what you are doing. `n` holds the names of your own keys or buttons, from SETUPS.names.
  hints(state,board,n=plainKeys()){
    if(n.feet&&state!=='foot'){
      const f=n.feet, [front,back]=['Front foot','Back foot'], L=f.left, R=f.right, all=[n.help,n.keys?'All keys':'All controls'], pop=[n.pop,'Hold to crouch, lift to pop'];
      return ({
        snow:board?[[L+' + '+R,'Same way: carve, tuck, stop'],['Against each other','Turn the board and slide'],['One foot alone','Press that end'],pop,all]:[[L+' + '+R,'Same way: carve, tuck, stop'],['Tips together','Pizza'],['Tips apart','Skate when slow'],pop,all],
        stopped:[[L+' + '+R,'Both forward: push off'],[n.boots,'Boots'],[n.bindings,board?'Unstrap':'Step out of skis'],[n.camera,'Camera'],all],
        air:[[L+' + '+R,'Same way: spin, flip'],...board?[['Against each other','Shifty']]:[['Tips apart','Spread eagle'],['One foot ahead','Daffy']],[n.rodeoL+', '+n.rodeoR,'Grab: that side’s stick picks which. The same way twice, the harder one']],
        tail:[[front,'Your balance'],[back,'Let up to come down'],['Against each other','Butter'],[n.pop,'Pop out of it']],
        nose:[[back,'Your balance'],[front,'Let up to come down'],['Against each other','Butter'],[n.pop,'Pop out of it']],
        rail:board?[[L+' + '+R,'Sideways: balance'],['One foot alone','Press that end'],[n.pop,'Lift to pop']]:[['One foot ahead, one back','Shove to stay up'],[L+' + '+R,'Sideways: balance'],[n.pop,'Lift to pop']]
      }[state==='land'?'air':state]||[]).filter(([k])=>k);
    }
    const kit=board?'board':'skis', turn=n.pair('left','right',' '), lean=n.pair('push','brake',' '), all=[n.help,n.keys?'All keys':'All controls'], look=n.one?[]:[[n.look,'Look']];
    return ({
      snow:[[n.push,'Push, tuck'],[turn,'Carve'],[n.brake,'Stop, tap to check speed'],[n.pop,'Hold to crouch, lift to pop'],[n.pop+' + '+lean,'Nose / tail press, '+turn+' to butter'],...n.one?[]:[[n.jump,'Pop and grab']],[n.camera,'Camera'],all],
      stopped:[[n.push,'Push off'],[n.boots,'Boots'],[n.bindings,board?'Unstrap':'Step out of skis'],[n.rodeoL,'Sit'],[n.ball,'Snowball'],...look,[n.camera,'Camera'],all],
      air:[[turn,'Spin'],[lean,'Front, back flip'],[n.pair('rodeoL','rodeoR',' '),'Rodeo'],[n.grab,'Grab, hold it to tweak'],[n.tweak,'Bigger grab']],
      land:[[n.brake,n.keys?'Hold to land in a tail press':'Half way: land in a tail press'],[n.push,n.keys?'Hold to land in a nose press':'Half way: land in a nose press'],[n.grab,'Grab']],
      tail:[[n.brake,n.keys?'Tap to stay up':'Lean back to stay up'],[n.push,'Pull back if you tip too far'],[turn,'Butter'],[n.pop,'Pop out of it']],
      nose:[[n.push,n.keys?'Tap to stay up':'Lean forward to stay up'],[n.brake,'Pull back if you tip too far'],[turn,'Butter'],[n.pop,'Pop out of it']],
      rail:[[turn,'Balance'],[n.keys?n.tweak:'','Gently'],[lean,'Nose / tail press'],[n.pop+' + '+lean,'Press, '+turn+' to butter'],[n.pop,'Lift to pop'],...n.one?[]:[[n.jump,'Pop off and grab']]],
      foot:[[n.body,'Walk'],[n.hands,'Hands'],[n.wave,'Wave'],[n.tweak,'Run'],[n.rodeoR,'Jump'],[n.rodeoL,'Sit'],[n.tail,'Crawl'],[n.nose,'Change your hold, or hands in pockets'],...look,[n.pop,'Pick up or put down your '+kit],[n.boots,'Boots'],[n.bindings,'Back into your '+kit]]
      ,sled:[[n.push,'Gas'],[n.brake,'Brake, then reverse'],[turn,'Steer and lean'],...look,[n.bindings,'Stop, then get off']]
    }[state]).filter(([k])=>k);
  },
  /* The hints on screen with a keyboard: your steering keys drawn where they are under your fingers, the pop key under them, and a few more beside it.
     Null when the steering has no keys of one letter each, or two feet of its own: then `hints` is shown as a short list. */
  glance(state,board,n=plainKeys()){
    const six=['rodeoL','push','rodeoR','left','brake','right'];if(!n.keys||n.feet||six.some(a=>!n[a]||n[a].length>1))return null;
    const [cells,bar,rows]=({
      snow:[{push:'Push',left:'Carve',brake:'Stop',right:'Carve'},'Hold, let go to pop',[['help','All keys']]],
      stopped:[{rodeoL:'Sit',push:'Push off',left:'Turn',right:'Turn'},'Pop',[['bindings',board?'Unstrap':'Step out'],['ball','Snowball'],['camera','Camera'],['help','All keys']]],
      air:[{rodeoL:'Rodeo',push:'Front flip',rodeoR:'Rodeo',left:'Spin',brake:'Backflip',right:'Spin'},n.one?'Hold + a direction: grab':'',n.one?[]:[[n.grab,'Grab']]],
      land:[{push:'Nose press',left:'Spin',brake:'Tail press',right:'Spin'},'',[]],
      tail:[{push:'Ease off',left:'Butter',brake:'Stay up',right:'Butter'},'Pop out',[]],
      nose:[{push:'Stay up',left:'Butter',brake:'Ease off',right:'Butter'},'Pop out',[]],
      rail:[{push:'Nose press',left:'Balance',brake:'Tail press',right:'Balance'},'Pop off',[]],
      foot:[{rodeoL:'Sit',push:'Walk',rodeoR:'Jump',left:'Left',brake:'Back',right:'Right'},'',[['hands','Hands'],['wave','Wave'],['ball','Snowball'],['tweak','Run'],['help','All keys']]],
      sled:[{push:'Gas',left:'Steer',brake:'Brake',right:'Steer'},'',[['bindings','Get off'],['camera','Camera'],['help','All keys']]],
      sledBack:[{push:'Gas',left:'Steer',brake:'Reverse',right:'Steer'},'',[['bindings','Get off'],['camera','Camera'],['help','All keys']]]
    })[state];
    return {cells:six.map(a=>[a,n[a],cells[a]||'']),bar:bar&&n.pop?['pop',n.pop,bar]:null,rows:rows.map(([a,t])=>[a,a in n?n[a]:a,t]).filter(([,k])=>k)};
  },
  table(board,n=plainKeys()){
    const turn=n.pair('left','right'), lean=n.pair('push','brake'), rodeo=n.pair('rodeoL','rodeoR'), both=(a,b)=>a&&b?a+' + '+b:'';
    const cams=['eye','near','mid','far'].map(a=>n[a]).filter(Boolean).join(' ');
    const two=n.feet&&[['Two feet',[[n.feet.left,'Your left foot, as you see it from behind'],[n.feet.right,'Your right foot'],['Both the same way','Everything steering does: carve, tuck, stop, spin and flip. One stick alone does it by half'],
      ...board?[['Against each other, sideways','Turns the board under you: a slide on your heels or toes, a butter in a press, a shifty in the air'],['Front foot alone, forward','Nose press'],['Back foot alone, back','Tail press. The other foot is your balance'],[n.pop+' in a press','An ollie or nollie']]
        :[['Tips together','Pizza, as strong as you make it'],['Tips apart','Skate when you are slow, a spread eagle in the air'],['One foot ahead, one back','A daffy in the air. On a rail, the shove that keeps you up']],
      [n.rodeoL+', '+n.rodeoR,'In the air: your left or right hand. The stick on that side picks the grab, the other one keeps you spinning. Change direction to change the grab, push the same way twice for the harder version']]]];
    if(two)return [...two,...KEYS.table(board,{...n,feet:null}).filter(([h])=>['Standing still','Camera','Ride'].includes(h))];
    return [
    ['On the snow',[[n.push,'Push off, then tuck'],[n.push&&n.push+', '+n.push,'Tap it over and over to push hard. On bumps, or strapped in on a board, your legs pump instead'],[turn,'Carve left / right'],[n.brake,(n.keys?'Hold for a '+(board?'hard stop':'hockey stop, or a pizza when you are slow'):'Pull all the way for a '+(board?'hard stop':'hockey stop')+', half way for a slow '+(board?'heel slide':'pizza'))+'. Tap for a speed check'],[n.keys&&both(n.tweak,n.brake),board?'Slide on your heels to a slow stop':'Slow pizza stop'],[n.pop,'Hold to crouch, lift to pop. A quick tap works too. Nothing pops until you let go'],[both(n.pop,n.brake),'Tail press. Add '+turn+' to butter around, up to a full 360'],[both(n.pop,n.push),'Nose press. Push after you press pop, or you just stay in your tuck'],['In a press','Keep the dot in the green. '+(n.keys?'Tap the key you lean with to stay up, tap the other one if you tip too far. Let go to settle':'A bit past half way holds it')+'. Steeper snow is harder. Too far and you dig in'],[n.pair('nose','tail'),'Nose / tail press without the crouch. Let go to settle'],[n.keys&&n.tweak,'Hold for gentler edges'],[!n.one&&n.jump,n.jump!==n.grab?'Pop, then grab. You can click in the crouch already':'Pop and grab in one press. Before a jump, it waits for the lip']]],
    ['In the air',[[turn,'Spin left / right'],[lean,'Front flip / backflip. Already holding it as you pop? It goes straight off the lip'],[both(n.brake,turn),'Cork'],[both(n.push,turn),'Bio'],[rodeo,'Rodeo left / right. Add '+n.push+' for a misty'],[rodeo&&rodeo+', then '+turn,'Keep turning for a 720 or 900. Spin first for a flatspin'],['Swing '+n.body+' round','Stick moves, as you pop or just after. Back then side: cork. Forward then side: misty. Side then back: flatspin. Side then forward: underflip. All the way round: a double'],[lean,(n.keys?'Press and hold':'Lean a little')+' just before you land, and you land in a nose or tail press'],[n.grab,n.one?'Grab. Your spin carries on by itself while you hold it':'Grab. Two directions at once reach the corners'],[n.grab&&n.grab+', keep holding','Tweak it: poke it out for extra points. '+(n.keys?'Let go':'Ease off')+' to bring it back'],[(n.tweak?n.tweak+', or ':'')+'tap twice','The bigger version of that grab'],[n.pop&&n.pop+', held','No-hands grab: '+(board?'shifty':'spread eagle')]]],
    ['On rails and boxes',[[turn,'Keep your balance'],[lean,'Press the nose / tail'],[both(n.pop,lean),'Press and use '+turn+' to butter. Your hips keep the balance'],['Lift '+both(n.pop,turn),'Pop and turn. With assists, swap mid-rail or spin out near the end'],['Hold '+turn+', then '+n.pop,'Hop off to that side, or onto the next rail'],['Pretzel','Reverse the last turn for a 270 out'],['K-Fed','On skis, front swap through downhill, then reverse for a 270 out'],[!n.one&&n.jump,'Pop off into a grab']]],
    ['Standing still',[[n.boots,'Buckle or loosen your boots'],[n.bindings,board?'Unstrap, or strap back in':'Step out of your skis, or click back in'],[n.body,'Walk, once you are out.'+(n.tweak?' '+n.tweak+' runs':'')],[n.pop,'On foot: pick up your '+(board?'board':'skis')+' and carry '+(board?'it':'them')+', or put '+(board?'it':'them')+' down'],[n.rodeoL,'Sit down in the snow, or get up'],[n.rodeoR,'On foot: jump. Running, it is a long leap'],['Walk into a rail or a wall','On foot: climb over it, or up it. Run at a rail and you vault it'],[n.tail,'On foot: crawl, or stand up'],[n.nose,'On foot: carry your '+(board?'board':'skis')+' another way: '+(board?'under either arm, low, or behind your back':'on either shoulder, low in one hand, or against your chest')+'. With empty hands, into your pockets'],['Walk up to a high bar or a tight gap','On foot: you duck under it, or turn your shoulder and slip through'],[!n.one&&n.look,'Look around']]],
    ['Camera',[[cams,'First person, near, middle, far'],[n.action,'Action cam: GoPro, DJI and Insta360 lenses and mounts'],[n.lens,'Action cam settings'],[n.camera,'Next camera'],[n.back,'Look back, as long as you hold it'],...n.keys?[['Right mouse','Hold to crouch, release to pop. Drag to grab.'],['Drag','Look around'],['Hold still on the picture','Look back']]:[]]],
    ['Ride',[[n.keys?(n.pause?n.pause+' or ':'')+'Esc':n.pause,'Pause'],[n.spot,'Marker. Tap to set it, tap again to go back to it at the same speed, hold to move it'],[n.restart,'Back to the top'],[n.hands,'On foot: what your hands can do. Then a number: wave, high five, fist bump, point, clap and more'],[n.wave,'On foot: wave, or a high five with a friend beside you'],[n.ball,'Throw a snowball, standing or rolling. You carry five, and pack more when you stand still'],[n.record,'Start or stop recording your line'],[n.hand,'Camera pole to your other hand'],[n.sound,'Slope sounds on or off'],[n.help,'This list']]]
    ].map(([h,rows])=>[h,rows.filter(([k])=>k)]).filter(([,rows])=>rows.length);
  }
};
const LEANT=.74, EASED=.12; // how far a held key leans you in a press, and where the opposite one takes you
/* How fast a held key brings on a turn: how quickly it starts and settles, per second. Null is straight there in a seventh of a second.
   The turn starts gently, so a tap is a small correction and a hold is a full carve. */
const KEYFEEL={soft:9,normal:14,quick:null};
/* Two sticks, two feet (the layouts called Two feet, see setups.js). Both sticks the same way is the ordinary steering. Against each other they are your feet:
   tips apart or together, one foot ahead, a board turned under you, or the weight on one end. feet.js does the rest with `splay` and `stagger`.
   L and R are [right, forward]. In the air a hand button turns the stick on its own side into that hand, and the other stick keeps spinning you.
   `mem` remembers a press between frames. Everything is as you see it from behind. */
const FLICK=.3; // seconds the stick may rest in the middle
function footwork(L,R,p,hands,mem,dt){
  const air=p.surface==='air', board=!!p.board, both=(a,b)=>Math.max(-1,Math.min(1,.62*(a+b))), past=v=>Math.max(0,(Math.abs(v)-.5)/.5);
  const leads=(p.goofy?-1:1)*(Math.cos(p.heading||0)<0?-1:1)>0, front=leads?L:R, back=leads?R:L;
  if(!air||!hands[0]&&!hands[1])mem.hand='';else if(!hands[mem.hand==='R'?1:0]||!mem.hand)mem.hand=hands[0]?'L':'R';
  if(mem.hand){
    const [x,y]=mem.hand==='L'?L:R, far=Math.hypot(x,y), a=x/far, b=y/far, way=far<.4?'':[b>.39&&'ArrowUp',b<-.39&&'ArrowDown',a>.39&&'ArrowRight',a<-.39&&'ArrowLeft'].filter(Boolean).join();
    // Out, back to the middle and out again is a flick: the second version of that grab. In between, the hand stays where it was.
    if(mem.held!==mem.hand)Object.assign(mem,{held:mem.hand,at:'',was:'',idle:0,out:0,more:false});
    if(way){
      if(mem.idle){mem.was=mem.at;mem.idle=mem.out=0;}
      mem.out+=dt;
      if(mem.out>.15)mem.was='';
      if(way===mem.was)mem.more=true;else if(way!==mem.at)mem.more=false;
      mem.at=way;
    }else{mem.idle+=dt;if(mem.idle>=FLICK){mem.at='';mem.more=false;}}
    mem.press=0;return {body:[...(mem.hand==='L'?R:L)],grab:mem.at?mem.at.split(','):[mem.hand==='L'?'ArrowLeft':'ArrowRight'],more:mem.more,splay:0,stagger:0,press:0};
  }
  mem.held='';
  let x=both(L[0],R[0]), y=both(L[1],R[1]), splay=board?(front[0]-back[0])/2:(R[0]-L[0])/2, stagger=board?(front[1]-back[1])/2:(L[1]-R[1])/2, press=0;
  if(board&&!air){
    // One foot alone loads its own end of the board. After that the other foot is your balance, and turning the feet against each other butters.
    const want=front[1]>.55&&Math.abs(back[1])<.3?1:back[1]<-.55&&Math.abs(front[1])<.3?-1:0;
    if(mem.press&&(mem.press>0?front:back)[1]*mem.press<.35)mem.press=0;
    if(!mem.press){mem.since=want?(mem.since||0)+dt:0;if(want){y=0;if(mem.since>.08)mem.press=want;}}
    if(mem.press&&p.v>1.2){press=mem.press;y=(press>0?back:front)[1];x=Math.max(-1,Math.min(1,x+splay));splay=0;}
  }else mem.press=mem.since=0;
  if(!board&&!air){
    if(p.rail)x=Math.max(-1,Math.min(1,x+.8*stagger)); // on steel the feet shove against each other, and that is what keeps you up
    else if(splay>.5&&p.v<6.5)y=Math.max(y,past(splay)); // tips apart and slow: skating
  }
  return {body:[x,y],grab:[],splay,stagger,press};
}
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
  let feet=null, left=[0,0], right=[0,0], held='';const foot_={}; // feet: two sticks for two feet, `true` when they are keys. held: what the hand was reaching for
  const lent=new Set(); // directions the steering hand is grabbing with
  function press(code,again=false){if(on(code))return;down.set(code,clock);if(code==='Space')popped=armed=true;if((code==='KeyQ'||code==='KeyE'||code==='KeyX'||code==='KeyZ')&&!again)asked.add(code);if(ARROWS.includes(code)&&!again){fresh=true;tapped.add(code);}}
  const lift=code=>{down.delete(code);glance.delete(code);};
  function clear(){down.clear();lent.clear();body=latch=null;armed=false;x=y=ease=0;driving=popped=snap=hand=looking=fresh=false;grab=want=plan=null;glance.clear();tapped.clear();asked.clear();}
  return {
    clear, held:on,
    press:code=>press(code), swing:code=>press(code,true), lift, tilt(x,y){body=[x,y];}, oneHand(v){one=!!v;}, feet(l,r){feet=l&&r?[l,r]:!!l;}, feel(v){turning=Object.hasOwn(KEYFEEL,v)?v:'normal';},
    step(dt,p){
      if(!(dt>0))return; // the first frame after a pause can arrive a hair before its own start time
      clock+=dt;
      const air=p.surface==='air', foot=!!p.foot, hard=shift();
      let m=null, own=body;
      if(feet&&!foot){
        if(feet===true){const go=(v,a,b,c,d)=>[ramp(v[0],axis(a,b),dt),ramp(v[1],axis(c,d),dt)];left=go(left,'KeyD','KeyA','KeyW','KeyS');right=go(right,'ArrowRight','ArrowLeft','ArrowUp','ArrowDown');}else [left,right]=feet;
        m=footwork(left,right,p,[on('KeyQ'),on('KeyE')],foot_,dt);own=m.body;p.feet={splay:m.splay,stagger:m.stagger};
        const now=m.grab.join();fresh=!!now&&!held;held=now;tapped.clear();glance.clear();
      }else{left=right=[0,0];held='';}
      
      /* body */
      let tx=own?own[0]:axis('KeyD','KeyA'), ty=own?own[1]:axis('KeyW','KeyS');
      /* One-handed: while pop is held in the air the steering picks the grab, and the body keeps doing what it was doing.
         Pop still held from the snow only counts once the steering has been let go, so a tuck at the lip is not a nose grab. */
      if(one&&!m){
        const push=Math.hypot(tx,ty), had=lent.size>0;
        if(!air&&!foot)armed=false;else if(push<.2)armed=true;
        const lend=on('Space')&&armed&&(air||foot), way=lend&&push>(had?.35:.5)?Math.atan2(tx,ty):null, c=way===null?0:Math.cos(way), s=way===null?0:Math.sin(way);
        for(const [code,want] of [['ArrowUp',c>.39],['ArrowDown',c<-.39],['ArrowRight',s>.39],['ArrowLeft',s<-.39]]){
          if(want&&!lent.has(code)&&!on(code)){press(code,had);lent.add(code);}else if(!want&&lent.delete(code))lift(code);
        }
        if(lend){latch||=foot?[0,0]:[x,y];[tx,ty]=latch;}else latch=null;
      }
      const off=m?0:axis('KeyE','KeyQ');
      if(air&&off){tx=off*.55;ty=ty>0?.83:-.83;}
      /* A key is all or nothing, but a press needs a feel. So in a press the key you lean with slides you a little past the sweet spot, letting
         go eases you back, and the opposite key pulls you back faster (hold it and the press ends), which is how tapping keeps you balanced. Shift leans right out.
         Pressed just before the snow, W or S leans only enough to land in a press. Held since before the jump, it still brakes. */
      const pressed=!own&&p.way&&!air&&!foot;
      if(pressed&&(on('KeyW')||on('KeyS'))){const push=ty*p.way;ty=p.way*(push>0?hard?.95:LEANT:EASED);}
      else if(!own&&air&&p.left<.5&&p.airTime>.15&&(hard||p.dipFree&&!p.plain&&Math.abs(p.flip)<3))ty*=.62;
      else if(!air&&!foot&&hard&&!own){tx*=.3;if(ty<0)ty=-.65;}
      if(air||foot||own){x=tx;y=ty;}
      else if(pressed){x=ramp(x,tx,dt);const rate=ty?ty*p.way<=EASED?y*p.way>.27?3:.1:2:tx?6:1.1;y+=Math.max(-rate*dt,Math.min(rate*dt,ty-y));}
      else{const k=p.surface==='snow'?KEYFEEL[turning]:null;x=k?curve(x,tx,k,dt):ramp(x,tx,dt);y=ramp(y,ty,dt);}
      if(x!==0&&(air||foot||own||pressed||p.surface!=='snow'))ease=x;
      p.run=hard;
      p.pressure=foot?0:m?m.press||axis('KeyZ','KeyX'):axis('KeyZ','KeyX');
      const moving=!!(x||y||tx||ty);
      // A gentle turn also grows from small to full, so a quick tap only trims your line.
      const turn=!air&&!foot&&!own&&!pressed&&p.surface==='snow'&&KEYFEEL[turning]?x*Math.abs(x)**.7:x;
      if(moving||driving)act.drive(-turn,y);
      driving=moving;
      /* hand: one press of an arrow is the whole grab. It pops for you, right away or at the lip if a jump is coming, and
         a quick tap still gets a short grab. Space, timed by hand, pops higher. */
      const rail=!air&&!foot&&p.surface!=='snow', riding=!foot&&!p.fix&&!p.done&&(air||rail||p.v>1.5);
      if(fresh&&!riding&&!m)ARROWS.forEach(c=>on(c)&&glance.add(c));
      const pair=ok=>[+ok('ArrowRight')-+ok('ArrowLeft'),+ok('ArrowUp')-+ok('ArrowDown')];
      const [ax,ay]=pair(c=>m?m.grab.includes(c):(on(c)||tapped.has(c))&&!glance.has(c)), arrow=ax||ay?ax+','+ay:null;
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
      if(grab){const [gx,gy]=grab.split(',').map(Number),n=Math.hypot(gx,gy);act.load(gx/n,gy/n,hard||!!m?.more);hand=true;}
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
if(typeof module!=='undefined')module.exports={KEYS,KEYFEEL,makeKeys,thumbAxes,footwork};
