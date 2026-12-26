/* STEEZ! Academy: the lessons and the teacher. No DOM and no graphics in here, so the tests can take every lesson on the real physics.
   A step shows the move first (`show` plays the same two thumbs you have), then hands you the controls and watches how you do.
   `goal(p,m)` looks at the ride every frame and returns how far along you are from 0 to 1, {done:'what went well'} or {miss:'what to change'}.
   Nothing here can be failed: a miss puts you back where the step starts, as often as you like. */
const ACADEMY=(()=>{
  const fast=v=>typeof SPEED==='undefined'?Math.round(v*3.6)+' km/h':SPEED.text(v), cap=s=>s[0].toUpperCase()+s.slice(1), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const backwards=p=>Math.cos(p.heading)<0;

  /* ---------- words for your controls ----------
     Each of these is an action and how to say it. `chip` is the same thing as a small picture: which thumb and which way, or the key. */
  const WAYS={push:'up',brake:'down',left:'left',right:'right'}, DIAL=['up','up and right','right','down and right','down','down and left','left','up and left'];
  const EDGE={up:'the top',down:'the bottom',left:'the left',right:'the right',side:'either side'};
// Balancing a press with a thumb or a stick.
  const SOFT={less:()=>'ease back toward the middle',more:()=>'push a little further',balance:()=>'Dot going right? Ease back toward the middle. Going left? Push a little further.'};
  function words(kind,n={},mirror=false){
    if(kind==='touch'){
      const a=mirror?'right':'left', b=mirror?'left':'right';
      return {kind,push:`push your ${a} thumb up`,brake:`pull your ${a} thumb all the way down`,ease:`pull your ${a} thumb half way down`,flick:`pull your ${a} thumb down a little and let go`,left:`slide your ${a} thumb left`,right:`slide your ${a} thumb right`,
        pop:`tap your ${b} thumb`,hold:`hold your ${b} thumb down`,lift:'lift it',grab:s=>`push your ${b} thumb ${DIAL[s]} and hold it`,free:'take your thumb off',
        ...SOFT,stick:`your ${a} thumb`,roll:(from,to)=>`roll your ${a} thumb from ${EDGE[from]} round to ${EDGE[to]}`,round:`roll your ${a} thumb all the way round the edge`,lean:way=>`push your ${a} thumb ${way} a little, about half way`,
        chip:(act,s)=>act in WAYS?{pad:a,way:WAYS[act],label:cap(a)+' thumb'}:act==='grab'?{pad:b,way:DIAL[s],label:cap(b)+' thumb'}:{pad:b,way:act==='hold'?'hold':'tap',label:cap(b)+' thumb'}};
    }
    const say=(name,verb)=>{const m=String(name||'').match(/^(.*) ([↑↓←→])$/);return m?`push the ${m[1].toLowerCase()} ${({'↑':'up','↓':'down','←':'left','→':'right'})[m[2]]}`:`${verb} ${name}`;};
    const dirs=[['gUp'],['gUp','gRight'],['gRight'],['gDown','gRight'],['gDown'],['gDown','gLeft'],['gLeft'],['gUp','gLeft']];
    const grabs=s=>n.one?n.pop+' + '+n[['push','push','right','brake','brake','brake','left','push'][s]]:dirs[s].map(a=>n[a]).join(' + ');
    // The steering stick as a whole. Four keys can't be rolled, so there one key follows the other.
    const stem=String(n.push||'').match(/^(.*stick) ↑$/i)?.[1].toLowerCase(), KEY={up:n.push,down:n.brake,left:n.left,right:n.right,side:`${n.left} or ${n.right}`};
    const moves=stem?{stick:'the '+stem,roll:(from,to)=>`roll the ${stem} from ${EDGE[from]} round to ${EDGE[to]}`,round:`roll the ${stem} all the way round`,lean:way=>`push the ${stem} ${way}, about half way`}:
      {stick:`${n.push}, ${n.brake}, ${n.left} and ${n.right}`,roll:(from,to)=>`hold ${KEY[from]}, add ${KEY[to]}, then let go of ${KEY[from]}`,round:`press ${n.push}, ${n.left}, ${n.brake} and ${n.right} one after the other, quickly`,lean:way=>`press and hold ${KEY[way]}`};
    const nudge=n.keys?{less:way=>`tap ${way<0?n.push:n.brake}`,more:way=>`hold ${way<0?n.brake:n.push}`,balance:way=>`Tap ${way<0?n.brake:n.push} to stay up. Tap ${way<0?n.push:n.brake} if you tip too far.`}:SOFT;
    return {kind,...nudge,...moves,...n.keys&&n.rodeoL&&n.rodeoR?{rodeo:{left:n.rodeoL,right:n.rodeoR,up:n.push}}:{},push:say(n.push,'hold'),brake:say(n.brake,'hold'),ease:n.keys?`hold ${n.tweak} and ${n.brake}`:say(n.brake,'hold')+' half way',flick:n.keys?`tap ${n.brake}`:say(n.brake,'tap')+' and let go',left:say(n.left,'hold'),right:say(n.right,'hold'),
      pop:n.pop==='Left stick ↑'?'raise the left stick and bring it back down':`tap ${n.pop}`,hold:n.pop==='Left stick ↑'?'raise the left stick and hold it':`hold ${n.pop}`,lift:n.pop==='Left stick ↑'?'lower it':'let go',grab:s=>!n.one&&['SA','SD'].includes(grabs(s))?`click ${grabs(s)} to grab, then click it again to release`:n.keys||n.one?`hold ${grabs(s)}`:`push ${[...new Set(dirs[s].map(a=>n[a].replace(/ [↑↓←→]$/,'').toLowerCase()))].map(x=>/stick/.test(x)?'the '+x:x).join(' and ')} ${DIAL[s]} and hold it`,free:'let go',
      chip:(act,s)=>/^rodeo/.test(act)?{key:n[act],label:''}:({key:act==='grab'?grabs(s):act==='hold'?'Hold '+n.pop:n[act==='pop'?'pop':act]||n.pop,label:''})};
  }

  // Keys are already "hold W"; thumbs and sticks need telling to stay there.
  const stay=s=>/^hold /.test(s)?s:s+' and hold it', far=s=>/^hold /.test(s)?s:s+' all the way';

  /* ---------- the moves, as thumbs ---------- `t` is seconds since the start. Left is +1, like the physics. */
  const still={x:0,y:0}, at=(...marks)=>t=>{let v=marks[0][1];for(const [s,to] of marks)if(t>=s)v=to;return v;};
  // Pop on the lip of a jump, or by the clock.
  const lip=(p,f)=>p.surface==='snow'&&p.lipIn!==null&&p.lipIn!==undefined&&p.lipIn<(f||.12);

  /* The stick on the way into a jump: crouch, swing the stick from one side to the other, let go when the word Pop lights up, and hold it out until `enough`. */
  const AT={up:0,left:90,side:90,down:180,right:270}, inFlip=p=>Math.abs(p.pitch)*180/Math.PI;
  function swing(from,to,enough){
    return p=>{
      const air=p.surface==='air', u=air?-p.airTime:p.lipIn===null||p.lipIn===undefined?9:p.lipIn;
      if(air&&(p.fled||enough(p))){p.fled=true;return {x:0,y:0};}
      if(!air)p.fled=false;
      const a=(AT[from]+(AT[to]-AT[from])*clamp((.22-u)/.2))*Math.PI/180, on=u<.42;
      return {x:on?Math.sin(a):0,y:on?Math.cos(a):0,pop:!air&&u<.75&&!p.popNow};
    };
  }
  const trickOf=p=>String(p.msg||'').split('  ')[0].split(' · ').pop();
  function flip(id,title,act,way,say,why){
    const want=id==='back'?-1:1;
    return {id,title,full:true,do:['hold',act],spot:'Practice jump',from:{back:46,v:12},say,why,show:swing(way,way,p=>inFlip(p)>235),
      goal:(p,m)=>{if(p.surface==='air'){m.over=Math.round(p.pitch/2/Math.PI);m.most=Math.abs(p.pitch)>Math.abs(m.most||0)?p.pitch:m.most||0;}
        return overJump(p,m,'Practice jump',()=>m.over*want>0?{done:m.over*want>1?`A double! One was enough. Let go sooner to land just one.`:`${title}, straight off the lip.`}:{miss:m.over?`That went the other way. Lean ${want<0?'back':'forward'} for this one.`:want>0?'No flip yet. Crouch first, then push forward and keep it there as you pop.':'No flip yet. Be leaning back already when you pop, and keep it there.'});},
      tip:(p,c)=>p.v<4?`${cap(c.push)} for speed, then let go.`:`${cap(c.hold)}, then ${c[act]}.`};
  }
  function roll(id,title,from,to,acts,why){
    const name={cork:/cork/i,misty:/misty/i,flat:/flatspin/i,under:/underflip/i}[id];
    return {id,title,full:true,do:['hold',...acts],spot:'Practice jump',from:{back:46,v:12.5},say:c=>`${cap(c.hold)}. As you pop, ${c.roll(from,to)} and keep it there.${from==='side'||to==='side'?' Either side works.':''}`,why,
      show:swing(from,to,p=>id==='cork'?p.left<.45:inFlip(p)>200),
      goal:(p,m)=>overJump(p,m,'Practice jump',()=>name.test(p.msg)?{done:`${trickOf(p)}!`}:/°|flip/i.test(p.msg)?{miss:`That was a ${trickOf(p)}. Start the roll at ${from==='side'?'one side':EDGE[from]} and end at ${to==='side'?'a side':EDGE[to]}.`}:{miss:'Nothing yet. Make one quick roll just as you leave the edge.'}),
      tip:(p,c)=>`One smooth move: ${c.roll(from,to)}.`};
  }
  function press(id,way,title,act,to,why){
    return {id,title,full:true,do:['hold',act],from:{v:7.5},say:c=>`${cap(c.hold)}, then ${c.kind==='keys'?c[act]:c.lean(to)}. ${c.balance(way)} Keep the dot in the middle for three seconds.`,why,
      show:(p,t)=>({x:0,y:t>.9?way*clamp(.62-.5*(p.balance||0),.3,.8):0,pop:t>.4}),
      goal:(p,m)=>{
        if(p.stats.falls>(m.falls||0))return {miss:'Too far over the end, and it dug in. Ease off a little when the dot goes right.'};
        const up=p.surface==='snow'&&p.press*way>.45;
        if(up&&Math.abs(p.balance)<.34)m.hold=(m.hold||0)+m.dt;
        return m.hold>3?{done:`${title}, held like a manual.`}:(m.hold||0)/3;
      },tip:(p,c)=>!p.low?`${cap(c.hold)} first, and keep it down.`:p.press*way<.45?`Now ${c.kind==='keys'?c[act]:c.lean(to)}.`:p.balance>.34?`Too far over. ${cap(c.less(way))}.`:p.balance<-.34?`Sinking back. ${cap(c.more(way))}.`:'Good. Keep it right there.'};
  }

  /* ---------- the lessons ---------- */
  const FUN='Fundamentals', FREE='Freestyle training', STICK='Stick tricks';
  const LESSONS=[
    {id:'welcome',name:'Welcome to the mountain',group:FUN,about:'Stand up, push off and feel the hill pull you down.',steps:[
      {id:'push',title:'Push off',do:['push'],from:{},say:c=>`${cap(c.push)} to push off.`,why:'You stand still until you push. After that the hill does the work.',
        show:(p,t)=>({x:0,y:t>.5?1:0}),goal:p=>p.v>4.2?{done:'You’re riding!'}:p.v/4.2,tip:(p,c)=>p.v<.4?`${cap(c.push)} and keep it there.`:''},
      {id:'glide',title:'Let it run',do:[],from:{v:4.5},say:c=>`Now ${c.free} and let the hill pull you.`,why:'You speed up by yourself. Steeper hills pull harder.',
        show:()=>still,goal:(p,m)=>{m.free=Math.abs(p.gas)<.2&&Math.abs(p.move)<.2?(m.free||0)+m.dt:0;return m.free>3?{done:`${fast(p.v)} without pushing.`}:m.free/3;},tip:(p,c)=>`${cap(c.free)}. Gravity is enough.`}
    ]},
    {id:'speed',name:'Moving and controlling speed',group:FUN,about:'Go faster in a tuck, slow down with speed checks.',steps:[
      {id:'tuck',title:'Tuck to go faster',do:['push'],from:{v:7},say:c=>`${cap(stay(c.push))} to crouch into a tuck. Reach ${fast(11.1)}.`,why:'A small body meets less wind.',
        show:()=>({x:0,y:1}),goal:p=>p.v>11.1?{done:`${fast(11.1)}. Fast!`}:clamp((p.v-7)/4.1),tip:(p,c)=>p.gas<.4?`${cap(stay(c.push))}.`:''},
      {id:'check',title:'Check your speed',do:['brake'],from:{v:11},say:c=>`Too fast? ${cap(c.flick)}. Do it until you are under ${fast(5.56)}.`,why:'A quick skid takes the edge off your speed. You never have to stop to feel in control.',
        show:(p,t)=>({x:0,y:t>.5&&t%.75<.22?-.6:0}),goal:(p,m)=>p.v<5.6&&p.v>.5&&m.t>.4?{done:'Nice and slow. That’s control.'}:p.v<=.5&&m.t>.4?{done:'You stopped completely. Shorter pulls only slow you down.'}:clamp((11-p.v)/5.4),tip:(p,c)=>`${cap(c.flick)}, then again.`}
    ]},
    {id:'turns',name:'Turning and carving',group:FUN,about:'Steer both ways, then lean in and hold a carve.',steps:[
      {id:'both',title:'Turn left, then right',do:['left','right'],from:{v:7},say:c=>`${cap(c.left)}, then ${c.right}. Make one turn each way.`,why:'You steer from the feet up. Let one turn finish before you start the next.',
        show:(p,t)=>({x:at([0,0],[.4,.8],[1.5,-.8],[3.6,0])(t),y:0}),goal:(p,m)=>{if(p.turn>.28)m.l=true;if(p.turn<-.28)m.r=true;return m.l&&m.r?{done:'One each way. You can go anywhere now.'}:(+!!m.l+ +!!m.r)/2;},
        tip:(p,c,m)=>m.l&&!m.r?`Good left. Now ${c.right}.`:m.r&&!m.l?`Good right. Now ${c.left}.`:`${cap(c.left)} or ${c.right} for a moment.`},
      {id:'carve',title:'Hold a carve',do:['left','right'],from:{v:9.5},say:c=>`${cap(far(c.left))} until the bar is half full. Then do the other side.`,why:'Tip onto your edges and wait. The turn comes to you.',
        show:(p,t)=>({x:at([0,0],[.3,1],[1.9,0],[2.05,-1],[4.6,0])(t),y:0}),goal:(p,m)=>{if(p.surface==='snow'&&Math.abs(p.move)>.75){const k=p.move>0?'l':'r';m[k]=(m[k]||0)+m.dt;}const l=clamp((m.l||0)/1.1),r=clamp((m.r||0)/1.1);return l===1&&r===1?{done:'Two clean carves.'}:(l+r)/2;},
        tip:(p,c,m)=>p.v<3?`${cap(c.push)} for some speed first.`:(m.l||0)>=1.1?`That side is done. Now ${c.right}.`:(m.r||0)>=1.1?`That side is done. Now ${c.left}.`:'All the way to the edge, then wait.'}
    ]},
    {id:'stops',name:'Stopping safely',group:FUN,about:'A slow stop for beginners, a hockey stop for later.',steps:[
      {id:'slow',title:b=>b?'Slide to a slow stop':'Pizza stop',do:['brake'],from:{v:5},say:(c,b)=>`${cap(stay(c.ease))} until you stand still.`,why:b=>b?'The board turns across the hill and you slide on your heels.':'Tips together, tails apart, like a slice of pizza.',
        show:(p,t)=>({x:0,y:t>.5?-.62:0}),goal:(p,m)=>p.v<.35&&m.t>.3?{done:'Stopped. Look uphill before you set off again.'}:clamp(1-p.v/5),tip:(p,c)=>`Keep holding. ${cap(c.ease)}.`},
      {id:'hockey',title:b=>b?'Hard stop':'Hockey stop',do:['brake'],from:{v:10},say:c=>`Going fast now. ${cap(stay(c.brake))}.`,why:b=>b?'Throw the board across the hill and sit into your heels.':'Throw both skis sideways and push into the snow.',
        show:(p,t)=>({x:0,y:t>.7?-1:0}),goal:(p,m)=>{if(p.stopping==='hockey')m.h=true;return p.v<.4&&m.t>.3?(m.h?{done:'A wall of snow. That’s how you stop in a hurry.'}:{miss:'You stopped, but slowly. Pull all the way, straight away.'}):clamp(1-p.v/10);},tip:(p,c)=>`${cap(c.brake)}. All the way.`}
    ]},
    {id:'switch',name:'Riding switch',group:FUN,about:'Switch means riding backwards. You need it to land half turns.',steps:[
      {id:'back',title:'Ride backwards',do:[],from:{v:5,sw:true},say:c=>`You’re facing uphill. Just stay calm and ride switch for 30 metres.`,why:'Look over your shoulder and keep your weight in the middle.',
        show:()=>still,goal:(p,m)=>{const d=p.s-m.from;return !backwards(p)?{miss:'You turned round. Let’s set you up switch again.'}:d>30?{done:'30 metres backwards.'}:clamp(d/30);},tip:(p,c)=>p.v<1.5?`${cap(c.push)} to get moving again.`:'Nothing to press. Feel how it rides.'},
      {id:'backturn',title:'Turn while switch',do:['left','right'],from:{v:7,sw:true},say:c=>`Still switch: ${c.left}, then ${c.right}.`,why:'The controls stay the same: left is still left on your screen.',
        show:(p,t)=>({x:at([0,0],[.4,.7],[1.6,-.7],[3.8,0])(t),y:0}),goal:(p,m)=>{if(!backwards(p))return {miss:'You turned round. Let’s set you up switch again.'};if(p.turn>.24)m.l=true;if(p.turn<-.24)m.r=true;return m.l&&m.r?{done:'You can turn both ways, backwards.'}:(+!!m.l+ +!!m.r)/2;},
        tip:(p,c,m)=>m.l?`Now ${c.right}.`:m.r?`Now ${c.left}.`:`${cap(c.left)}, gently.`}
    ]},
    {id:'jump',name:'Your first jump',group:FREE,about:'Pop on the flat, then take it to a small jump.',steps:[
      {id:'pop',title:'Pop',do:['pop'],from:{v:6},say:c=>`${cap(c.pop)} to pop off the snow.`,why:'Bend, then spring up off both feet.',
        show:(p,t)=>({x:0,y:0,pop:t>.7&&t<.8}),goal:(p,m)=>landed(p,m,air=>air>.25&&{done:`${air.toFixed(1)} seconds in the air.`},()=>0),tip:(p,c)=>`${cap(c.pop)}.`},
      {id:'load',title:'Crouch, then pop higher',do:['hold'],from:{v:7},say:c=>`${cap(c.hold)} to crouch, then ${c.lift} to spring up.`,why:'The longer spring gives you more height.',
        show:(p,t)=>({x:0,y:0,pop:t>.4&&t<1.3}),goal:(p,m)=>{if(p.low)m.low=p.lowTime;return landed(p,m,air=>m.low>.3?{done:`${air.toFixed(1)} seconds. You loaded up and sprang.`}:{miss:'That was a quick tap. Hold it a little longer first.'},()=>clamp((m.low||0)/.5)*.6);},tip:(p,c)=>`${cap(c.hold)}, count to one, then ${c.lift}.`},
      {id:'first',title:'Land your first jump',big:true,do:['hold'],spot:'First jump',from:{back:26,v:8.5},say:c=>`Ride straight at the jump. ${cap(c.hold)}, then ${c.lift} at the edge.`,why:'Bent knees up the ramp, stand tall off the edge, bend again to land. If you hold on too long you roll off the edge, so let go in time.',
        show:(p,t)=>({x:0,y:0,pop:t>.5&&!lip(p)&&p.surface==='snow'&&t<4}),goal:(p,m)=>overJump(p,m,'First jump',air=>({done:`First jump landed! ${air.toFixed(1)} seconds of air.`})),tip:(p,c)=>p.v<3?`${cap(c.push)} for more speed.`:`${cap(c.hold)} on the way up.`}
    ]},
    {id:'tricks',name:'Spins and grabs',group:FREE,about:'A grab, a half turn and a full 360.',steps:[
      {id:'grab',title:'Grab',do:['pop','grab'],grab:2,spot:'Practice jump',from:{back:34,v:11},say:c=>`In the air, ${c.grab(2)}.`,why:'Bring your knees up to your hand. Let go before you land.',
        show:(p,t)=>p.surface==='air'?{x:0,y:0,hand:p.airTime>.2&&p.left>.3?[1,0]:null}:{x:0,y:0,pop:lip(p,.4)&&!lip(p,.1)},
        goal:(p,m)=>{if(p.surface==='air'&&p.grabbed)m.grab=p.grabbed;return overJump(p,m,'Practice jump',()=>m.grab?{done:`${m.grab}! Hold it longer for more style.`}:{miss:'Landed, but no grab yet. Reach for it as soon as you take off.'});},tip:(p,c)=>`Wait until you are in the air, then ${c.grab(2)}.`},
      {id:'180',title:'Spin a 180',do:['pop','left'],spot:'Practice jump',from:{back:34,v:11},say:c=>`In the air, ${c.left} for half a turn, then ${c.free}. You land switch.`,why:'Turn your head and shoulders first. The rest follows.',
        show:(p,t)=>p.surface==='air'?{x:Math.abs(p.yaw-p.startYaw)<2?1:0,y:0}:{x:0,y:0,pop:lip(p,.4)&&!lip(p,.1)},
        goal:(p,m)=>spun(p,m,180),tip:(p,c)=>`Straight off the jump, ${c.left}.`},
      {id:'360',title:'Spin a 360',do:['pop','left'],spot:'Practice jump',from:{back:42,v:12.5},say:c=>`All the way round. ${cap(c.hold)}, ${c.lift} at the edge, then ${c.left} until you see the landing.`,why:'Look over your shoulder and find the snow again past half way.',
        show:(p,t)=>p.surface==='air'?{x:Math.abs(p.yaw-p.startYaw)<5?1:0,y:0}:{x:0,y:0,pop:t>.6&&!lip(p,.1)},
        goal:(p,m)=>spun(p,m,360),tip:(p,c)=>`Keep the spin held longer than for the 180.`}
    ]},
    {id:'rails',name:'Rails and boxes',group:FREE,about:'Ride a wide box, slide it sideways, then meet a rail.',steps:[
      {id:'box',title:'Ride along a box',do:[],spot:'Learner box',from:{back:20,v:7.5},say:c=>`Roll straight onto the box and stay on it to the end.`,why:'Boxes are slippery. Stay flat on your feet and don’t steer.',
        show:()=>still,goal:(p,m)=>onRail(p,m,()=>({done:'Clean, end to end.'})),tip:(p,c)=>p.v<2?`${cap(c.push)} for more speed.`:'Point straight at it and stand still.'},
      {id:'slide',title:'Slide it sideways',do:['pop','left'],spot:'Learner box',from:{back:20,v:8},say:c=>`Before the box, ${c.pop}, then ${c.left} for a moment to land across it.`,why:'Keep your weight over the middle and look at the far end, not at your feet.',
        show:(p,t)=>p.surface==='air'&&!p.rail?{x:p.airTime<.5?1:0,y:0}:p.surface==='snow'&&!m0(p)?{x:0,y:0,pop:!!p.nextRail&&p.nextRail.s+p.nextRail.on-p.s<p.v*.42&&p.nextRail.s+p.nextRail.on-p.s>p.v*.36}:{x:0,y:0},
        goal:(p,m)=>{if(p.rail&&Math.abs(Math.sin(p.yaw-p.turn))>.7)m.side=true;return onRail(p,m,()=>m.side?{done:'A real slide. Style!'}:{miss:'You rode it straight. Add a little turn while you are in the air.'});},tip:(p,c)=>`${cap(c.pop)} just before the box, then ${c.left}.`},
      {id:'rail',title:'Your first rail',do:['pop'],spot:'Practice rail',from:{back:22,v:8.5},say:c=>`Same again on a thin rail. ${cap(c.pop)} onto it, then keep the dot in the middle with small nudges.`,why:'Tipping left? Nudge right. Small moves only.',
        show:(p,t,m)=>p.rail?{x:clamp(-(p.tip*1.1+p.tipV*.35),-1,1)*railSign,y:0}:p.surface==='snow'&&!m0(p)?{x:0,y:0,pop:!!p.nextRail&&p.nextRail.s+p.nextRail.on-p.s<p.v*.42&&p.nextRail.s+p.nextRail.on-p.s>p.v*.36}:still,
        goal:(p,m)=>onRail(p,m,()=>({done:'First rail. You’re a park rider now.'})),tip:(p,c)=>`${cap(c.pop)} when the pad lights up.`}
    ]},
    /* From here on the lessons need every control, so `full` switches Simple controls off for as long as the step lasts. */
    {id:'timing',name:'Perfect pop',group:STICK,about:'Load up, watch the line drop, let go when the word Pop lights up.',steps:[
      {id:'charge',title:'Load the pop',full:true,do:['hold'],from:{v:7},say:c=>`${cap(c.hold)} and watch the pop bar fill. Let go when it is full.`,why:'A full bar is a deep crouch. It gives you the biggest pop.',
        show:(p,t)=>({x:0,y:0,pop:t>.4&&t<1.7}),goal:(p,m)=>{if(p.charge>.9)m.full=true;m.load=p.charge;return landed(p,m,air=>m.full?{done:`Full pop. ${air.toFixed(1)} seconds of air on flat snow.`}:{miss:'You let go before the bar was full. Hold on a little longer.'},()=>(m.load||0)*.7);},tip:(p,c)=>`${cap(c.hold)} until the pop bar is full.`},
      {id:'perfect',title:'Let go on the edge',full:true,do:['hold'],spot:'Practice jump',from:{back:46,v:11.5},say:c=>`${cap(c.hold)} on the way in. A white line drops onto the pop bar as the edge comes up. ${cap(c.lift)} the moment the word Pop lights up.`,why:'Too early and the ramp eats your pop. Right on the edge you get all of it.',
        show:(p,t)=>({x:0,y:0,pop:t>.5&&p.surface==='snow'&&!p.popNow&&t<9}),goal:(p,m)=>{if(p.windup)m.green=!!p.windup.perfect;if(p.msg==='Popped early')m.early=true;
          return overJump(p,m,'Practice jump',()=>m.green?{done:'Perfect pop, right on the edge.'}:{miss:m.early||m.green===false?'A bit early. Wait until the word Pop lights up.':'You held on past the edge. Let go as soon as the word Pop lights up.'});},tip:(p,c)=>`${cap(c.hold)} now, and wait for the word Pop to light up.`}
    ]},
    {id:'flips',name:'Flips off the lip',group:STICK,about:'Lean before you pop and go straight into a flip.',steps:[
      flip('back','Backflip','brake','down',c=>`${cap(c.hold)}, then ${c.brake} before the edge and keep it there. ${cap(c.lift)} when the word Pop lights up. You go straight into a backflip.`,'Look back for the snow and let your hips follow. When you see the landing, let go.'),
      flip('front','Front flip','push','up',c=>`${cap(c.hold)} first, then ${c.push} and keep it there. Pop when the word Pop lights up.`,'Pop first, then roll forward over your toes. If you push before you crouch, you just tuck.')
    ]},
    {id:'rolls',name:'Roll the stick',group:STICK,about:'Cork, misty, flatspin and underflip, one roll each.',steps:[
      roll('cork','Cork','down','side',['brake','left'],'Back, then round. You spin leaning over, with your feet up beside you.'),
      roll('misty','Misty','up','side',['push','left'],'A front flip that turns. Forward, then round.'),
      roll('flat','Flatspin','side','down',['left','brake'],'Turn first, then lie back into it.'),
      roll('under','Underflip','side','up',['left','push'],'Turn first, then dive under your own shoulder.')
    ]},
    {id:'presses',name:'Presses and balance',group:STICK,about:'Hold a tail or nose press like a manual, then land in one.',steps:[
      press('tail',-1,'Tail press','brake','down',b=>b?'Weight on the back foot, front foot light.':'Sit back over the tails and let the tips float.'),
      press('nose',1,'Nose press','push','up',b=>b?'Weight over the front foot, back foot light.':'Lean over the tips and let the tails float.'),
      {id:'land',title:'Land in a press',full:true,do:['hold','brake'],spot:'Practice jump',from:{back:40,v:10.5},say:c=>`Pop off the jump and wait. Just before you land, ${c.lean('down')}. ${c.kind==='keys'?c.balance(-1):'Keep it there.'}`,why:'A small lean dips your tails, so they touch first. All the way back is still a brake.',
        show:p=>p.surface==='air'?{x:0,y:p.left<.36&&p.airTime>.4?-.62:0}:p.manual?{x:0,y:-.62-.5*(p.balance||0)}:{x:0,y:0,pop:p.lipIn!==null&&p.lipIn<.8&&!p.popNow},
        // Any nose or tail press that starts as you touch down or within a second of it counts, whichever way you started it.
        goal:(p,m)=>{
          const press=p.surface==='snow'&&(p.way||Math.abs(p.press)>.3&&Math.sign(p.press));
          if(press&&m.jumped){m.hold=(m.hold||0)+m.dt;if(m.hold>.35)return {done:`Straight into a ${press<0?'tail':'nose'} press. So smooth.`};}
          if(p.stats.falls)return {miss:p.msg.endsWith('dug in')?'You held it too far over. Ease off as the dot goes right.':fell(p)};
          if(p.surface==='air'){m.jumped=m.jumped||p.s>m.spot.s+m.spot.lip-2;return .5;}
          if(!m.jumped)return p.s>m.spot.s+m.spot.lip+3?{miss:'You went round the jump. Ride straight at the middle.'}:clamp((p.s-m.from)/(m.spot.s+m.spot.lip-m.from))*.4;
          if(press)return .6+.4*m.hold/.35;
          m.flat=(m.flat||0)+m.dt;return m.flat>1.1?{miss:m.hold?'You had it, then let it drop. Keep leaning after you land.':'You landed flat. Start leaning just before you touch down.'}:.6;
        },tip:(p,c)=>`Wait until the snow comes up, then ${c.lean('down')}.`}
    ]}
  ];
  const railSign=1, m0=p=>p.touchAge<1&&p.stats.rails>0;

  /* ---------- reading a landing ---------- */
  function landed(p,m,good,wait){
    if(p.surface==='air'){m.air=p.airTime;return .7;}
    if(m.air===undefined)return wait();
    const air=m.air;m.air=undefined;
    if(p.stats.falls>(m.falls||0)){m.falls=p.stats.falls;return {miss:fell(p)};}
    return good(air)||0;
  }
  const fell=p=>p.msg==='Off balance'?'Not quite round. Turn a bit more, or let go sooner.':p.msg==='Landed flat'?'You flew too far. A little less speed.':'Down you go. No harm done, try again.';
  function overJump(p,m,name,good){
    const f=m.spot;if(p.surface==='snow'&&m.air===undefined&&p.s>f.s+f.lip+3)return {miss:'You went round the jump. Ride straight at the middle.'};
    if(p.surface==='air'&&p.s>f.s+f.lip-2)m.jumped=true;
    return landed(p,m,air=>m.jumped?good(air):undefined,()=>p.surface==='snow'?clamp((p.s-m.from)/(f.s+f.lip-m.from))*.6:.7);
  }
  function spun(p,m,want){
    if(p.surface==='air')m.turned=Math.abs(p.yaw-p.startYaw)*180/Math.PI;
    return overJump(p,m,'',()=>{const n=Math.round((m.turned||0)/180)*180;return n===want?{done:want===180?'180! You’re riding switch now.':'360! Everyone on the lift saw that.'}:n<want?{miss:`That was ${n?'a '+n:'straight'}. Hold the spin for longer.`}:{miss:`${n}! More than you needed. Let go of the spin sooner.`};});
  }
  function onRail(p,m,good){
    const f=m.spot, end=f.s+f.off;
    if(p.rail){m.on=true;m.last=p.s;return .3+.6*clamp((p.s-f.s-f.on)/(f.off-f.on));}
    if(p.surface==='air')return m.on?.9:.3;
    if(m.on)return p.stats.falls>(m.falls||0)&&m.last<end-1.5?{miss:'You slipped off. Small nudges keep you over the middle.'}:m.last>end-2.5?good():{miss:`You left it ${Math.round(end-m.last)} m before the end. Stay on a little longer.`};
    if(p.s>f.s+f.on+1.5)return {miss:p.stats.falls?'Caught the edge. Come in straight, over the middle.':'You passed beside it. Aim for the middle.'};
    return clamp((p.s-m.from)/(f.s+f.on-m.from))*.3;
  }

  /* ---------- the teacher ----------
     world: {stats(), dropAt({s,x,v,sw}), features(), hands:{drive,load,release}, clear()}. `tell(event,data)` says what changed. */
  function makeTeacher(world,tell,o={}){
    let lesson=null, i=0, phase='off', t=0, m={}, tries=0, held=false, note='', idle=0, tip='';
    const step=()=>lesson?.steps[i], pick=(v,...a)=>typeof v==='function'?v(...a):v;
    function place(){
      const s=step(), {back=0,...from}=s.from, f=s.spot?world.features().find(f=>f.name===s.spot):null;
      world.clear();held=false;
      const level=s.full?'intermediate':undefined;
      world.dropAt(f?{...from,s:f.s-back,x:f.x,level}:{s:from.v||from.sw?22:4,x:0,...from,level});
      const p=world.stats();m={t:0,dt:0,from:p.s,spot:f,falls:0};t=idle=0;tip='';
    }
    const set=(to,data)=>{phase=to;tell(to,data);};
    function show(){place();set('show');}
    function turn(){place();set('try');}
    function thumbs(a,h){
      h.drive(a.x,a.y);
      if(a.hand){h.load(a.hand[0],a.hand[1]);held=true;}
      else if(a.pop){if(!held){h.load(0,0);held=true;}}
      else if(held){h.release();held=false;}
    }
    return {
      LESSONS,
      get on(){return !!lesson;}, get phase(){return phase;}, get lesson(){return lesson;}, get index(){return i;}, get step(){return step();}, get tries(){return tries;}, get note(){return note;}, get mine(){return !!lesson&&phase!=='show';},
      start(id,at=0){lesson=LESSONS.find(l=>l.id===id)||LESSONS[0];i=Math.min(at,lesson.steps.length-1);tries=0;note='';o.demo===false?turn():show();},
      stop(){lesson=null;world.clear();set('off');},
      // Your turn now, or see it once more, or try again, or leave this step for later.
      ready(){if(phase==='show')turn();}, again(){if(lesson)show();}, retry(){if(lesson){turn();}}, skip(){if(lesson)next(true);},
      tick(dt,p){
        if(!lesson||!(dt>0))return;
        t+=dt;m.t=t;m.dt=dt;
        const s=step();
        if(phase==='show'){
          thumbs(s.show(p,t,m),world.hands);
          const r=m.shown?null:s.goal(p,m);if(r?.done||r?.miss){m.shown=true;m.over=t;tell('shown',{id:s.id,ok:!!r.done});}
          if(m.shown&&t>m.over+.9||t>14)turn();
          return;
        }
        if(phase==='try'){
          const r=s.goal(p,m);
          if(r?.done){note=r.done;set('good',{note,last:i===lesson.steps.length-1,big:!!s.big});t=0;return;}
          if(r?.miss){tries++;note=r.miss;set('miss',{note,tries});t=0;return;}
          tell('bar',clamp(+r||0));
          if(p.done||!s.spot&&p.s>322){place();tell('back');return;}
          if(s.spot&&t>16&&p.v<.5){place();tell('back');return;}
          idle+=dt;if(idle>4.5&&s.tip){idle=0;const say=s.tip(p,o.words(),m);if(say&&say!==tip){tip=say;tell('tip',say);}}
          return;
        }
        if(phase==='miss'&&t>(o.missFor||2.4)){turn();return;}
        if(phase==='good'&&t>(o.goodFor||2)){next(false);}
      }
    };
    function next(skipped){
      if(i<lesson.steps.length-1){i++;tries=0;note='';o.demo===false?turn():show();}
      else{const id=lesson.id;world.clear();phase='end';tell('end',{id,skipped,next:LESSONS[LESSONS.findIndex(l=>l.id===id)+1]||null});}
    }
  }
  return {LESSONS,words,makeTeacher,cap,DIAL};
})();
if(typeof module!=='undefined')module.exports=ACADEMY;
