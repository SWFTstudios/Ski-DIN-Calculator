/* How to do each trick in the game, and where to practise it. No DOM. `plan` is the same thing for a machine: the tests ride it on the real physics.
   Left is +1, as in the physics. The rider's dial of grabs comes in from rider.js, so a change there changes the instructions too. */
const HOWTO=(()=>{
  const sum=m=>Math.abs(m.spin||0)+Math.abs(m.flip||0), way=n=>n>0?'left':'right', cap=s=>s[0].toUpperCase()+s.slice(1);
  // Which way to push for a grab, and whether it takes two taps.
  function reach(dial,grab){
    const i=dial.ring.findIndex(([a])=>a===grab);if(i>=0)return {sector:i,twice:false};
    const j=dial.ring.findIndex(([,b])=>b===grab);if(j>=0)return {sector:j,twice:true};
    const k=dial.rest.indexOf(grab);return k<0?null:{sector:-1,twice:k>0,thrice:k>1};
  }
  /* Moves with a roll of the stick: from one side round to another, as you pop. */
  function rolled(m){
    const s=Math.sign(m.spin||0), f=m.flip||0, side=s>0?'left':'right';
    // Riding switch you face uphill, so back and forward swap over and the rolls name other tricks. Those are done by leaning into a corner.
    if(!s||m.sw&&!m.over)return null;
    if(Math.abs(f)>360)return f<0?{from:'down',to:side,round:true}:null;
    if(f>0)return {from:'up',to:side};
    if(f&&m.over)return {from:side,to:m.sw?'up':'down'};
    return !f&&m.cork>0?{from:'down',to:side}:null;
  }
  /* Where the stick goes in the air: sideways spins, up and down flips, and in between goes off axis. */
  function stick(m){
    const s=Math.sign(m.spin||0)*(m.kind==='pipe'?m.side||1:1), f=(m.flip||0)*(m.sw&&m.spin&&!m.over?-1:1), cork=(m.cork||0)*(m.sw?-1:1);
    if(f&&!s)return {x:0,y:Math.sign(f),name:f>0?'front':'back'};
    if(f)return {x:s*.6,y:Math.sign(f)*.8,name:f>0?'misty':'rodeo'};
    if(cork)return {x:s*.86,y:cork>0?-.5:.5,name:cork>0?'cork':'bio'};
    return s?{x:s,y:0,name:'spin'}:null;
  }
  /* Each row is {part, do, text}. `do` lists the controls to light up, as [action, sector], in the order you press them. `turns` marks one action
     that rolls into the next, and `twice` a grab that takes two taps.
     c is words() from academy.js. */
  function steps(t,c,dial){
    const m=t.motion, out=[], add=(part,acts,text)=>out.push({part,do:acts,text:cap(text)});
    const jumps=['jump','flat','pipe'].includes(m.kind);
    if(jumps){
      if(m.sw)add('Approach',[],'the practice button starts you switch. Don’t steer on the way in.');
      else if(m.kind==='pipe')add('Approach',[[m.side>0?'left':'right']],`${m.side>0?c.left:c.right} until you ride up the ${m.side>0?'left':'right'} wall, then ${c.free}.`);
      else if(m.kind==='jump')add('Approach',[['push']],`${c.push} for speed, and ride straight at the jump.`);
      add('Takeoff',[['hold']],`${c.hold}, then ${c.lift} ${m.kind==='flat'?'to pop':'right at the lip'}.`);
      const s=stick(m), side=s&&s.x?(s.x>0?'left':'right'):m.dir<0?'right':'left';
      const j=rolled(m), about=n=>n===180?'half a turn':n===360?'one full turn':n===540?'one and a half turns':(n===720?'two':n===1080?'three':n/360)+' full turns';
      if(j){add('Rotation',[[j.from==='down'?'brake':j.from==='up'?'push':j.from],[j.to==='down'?'brake':j.to]],j.round?`as you pop, ${c.round}. Start at ${c.kind==='keys'?'the back':'the bottom'}, go ${side} first, and ${Math.abs(m.spin)<360?'let go as soon as you have turned sideways. Both flips finish by themselves':'hold it out until you have been round twice'}.`:`as you pop, ${c.roll(j.from,j.to)}. Keep it there for ${about(Math.abs(m.spin||0))}.${m.flip?' The flip finishes by itself.':''}`);out.at(-1).turns=true;}
      else if(s&&(s.name==='front'||s.name==='back'))add('Rotation',[[s.name==='front'?'push':'brake']],`${s.name==='front'?`crouch first, then ${c.push}`:`${c.brake} before the lip`} and keep it there as you pop. ${cap(c.free)} when you see the landing.`);
      else if(s){
        const n=(sum(m)), until=m.flip&&Math.abs(m.flip)>360?'until you have been round twice':m.flip?'until you see the landing':n>=720?`through ${n/360===2?'two full turns':n/360+' turns'}`:n===180?'for half a turn':n===360?'for one full turn':'for one and a half turns';
        const hold={spin:[[[side]],`${c[side]} ${until}.`],front:[[['push']],`${c.push} ${until}.`],back:[[['brake']],`${c.brake} ${until}.`],
          cork:[[['brake'],[side]],`${c.kind==='keys'?`${c[side]}, and ${c.brake} with it`:`${c[side]}, and add a little down`}. Hold that angle ${until}.`],bio:[[['push'],[side]],`${c.kind==='keys'?`${c[side]}, and ${c.push} with it`:`${c[side]}, and add a little up`}. Hold that angle ${until}.`],
          rodeo:c.rodeo?[[['rodeo'+(side==='left'?'L':'R')]],`hold ${c.rodeo[side]} ${until}.`]:[[['brake'],[side]],`push down and ${side} at the same time, more down than ${side}, ${until}.`],
          misty:c.rodeo?[[['push'],['rodeo'+(side==='left'?'L':'R')]],`hold ${c.rodeo.up} and ${c.rodeo[side]} ${until}.`]:[[['push'],[side]],`push up and ${side} at the same time, more up than ${side}, ${until}.`]}[s.name];
        // One flip only: ease off the up or down, and the spin carries on.
        if((s.name==='rodeo'||s.name==='misty')&&Math.abs(m.spin)>=360)hold[1]+=` Then only ${c[side]} to keep turning.`;
        if(m.over)add('Rotation',hold[0],`start the spin first with ${c[side]}, then ${hold[1]}`);else add('Rotation',...hold);
      }
      const g=m.grab&&reach(dial,m.grab);
      if(g){const say=g.sector<0?`${c.hold} in the middle, without picking a side`:c.grab(g.sector);add('Grab',[g.sector<0?['hold']:['grab',g.sector]],`${g.thrice?'as soon as you are up, tap twice in the middle and then ':g.twice?'as soon as you are up, tap that way once and then ':''}${say}. ${g.thrice?'Three taps give this one.':g.twice?'Two taps give this version.':'Keep it there for more style.'}`);out.at(-1).twice=g.twice;}
      add('Landing',[],`${c.free} as the snow comes up. You level out by yourself${m.kind!=='pipe'&&((m.spin||0)+(m.flip||0))/180%2?', and ride away '+(m.sw?'forward':'switch'):''}.`);
      return out;
    }
    if(m.kind==='rail'){
      const side=n=>n>0?'left':'right', a=m.in||0, b=m.out||0, turn=n=>Math.abs(n)===90?'for a moment':Math.abs(n)===180?'for half a turn':`until you have turned ${Math.abs(n)}`;
      if(angled(t))add('Approach',[],`come in from the side, with the rail on your ${side(m.side)} and the board pointing a little across it. The lab starts you on that line, so don’t steer.`);
      else add('Approach',[['push']],`line up straight with the ${m.box?'box':'rail'}, with a little speed.`);
      add('Takeoff',[[t.sport==='board'&&(a||!m.box)?'hold':'pop']],a||!m.box?t.sport==='board'?`${c.hold} to get low, then ${c.lift} about half a second before it.`:`${c.pop} just before it.`:'no pop needed. Ride straight on.');
      if(a)add('Rotation',[[side(a)]],`in the air, ${c[side(a)]} ${turn(a)}, so you land ${Math.abs(a)%180?'across it':'straight on it'}.${Math.abs(a)===270?' With riding help on, tap that way first, then press it again and hold.':''}`);
      // Weight on one end of a snowboard: the same push that brakes or speeds up on snow.
      const on=(n,again)=>add(n?n<0?'Tail':'Nose':'Flat',n?[[n<0?'brake':'push']]:[],n?`${again?'then':'on the rail,'} ${n<0?c.brake:c.push} and hold it, to stand on the ${n<0?'tail':'nose'}.`:`${again?'then':'on the rail,'} ${c.free}, so the board lies flat.`), press=m.stand||[];
      if(press.length)on(press[0]);else add('Slide',[['left'],['right']],'keep the dot in the middle with small nudges.');
      if(!m.swap)press.slice(1).forEach(n=>on(n,true));
      for(const s of [m.swap,m.second])if(s)add('Swap',[['pop'],[side(s)]],`half way along, ${c.pop} and ${c[side(s)]} ${Math.abs(s)===90?'for a moment, so you land across the rail':'to swap round'}.`);
      if(m.swap)press.slice(1).forEach(n=>on(n,true));
      // Off the end the feet turn back in line by themselves. A push there would throw another half turn on top.
      if(b&&Math.abs(b)<=90&&b===-a-(m.swap||0)-(m.second||0))add('Landing',[],`${press.at(-1)?`${c.free} near the end, and let it`:'let it'} run off. You turn straight again by yourself.`);
      else add('Landing',b?[['pop'],[side(b)]]:[],b?`at “Pop off!”, ${c.pop} and ${c[side(b)]} ${turn(b)}.`:'let it run off the end and bend your knees.');
      return out;
    }
    if(m.kind==='butter'){
      add('Load up',[['hold']],`${c.hold} and keep it there.`);add('Press',[['brake']],`now ${c.brake} to stand on the tail, or ${c.push} for the nose.`);
      if(m.spin)add('Rotation',[['left']],`still holding, swing it round: ${c.left}.`);
      add('Finish',[],`${c.free} to settle, or ${c.lift} to pop out of it.`);return out;
    }
    const plain={wedge:[['brake'],`${c.ease} at a slow speed.`],slip:[['brake'],`${c.ease} and hold it.`],leaf:[['brake'],`${c.ease}, then add ${c.left} and ${c.right}.`],stop:[['brake'],`get some speed, then ${c.brake}.`],
      switch:[['left'],`the practice button starts you switch. ${cap(c.left)}, then ${c.right}, gently.`],drop:[['hold'],`${c.hold}, then ${c.lift} at the edge.`],bumps:[['hold'],`${c.hold} before each bump to soak it up.`]}[m.kind];
    if(plain)add('Do it',[plain[0]],plain[1]);
    else if(m.kind!=='skin')add('Do it',[['left'],['right']],`${c.left}, then ${c.right}. Hold each turn until it finishes.`);
    return out;
  }
  const angled=t=>t.motion.kind==='rail'&&t.sport==='board'&&!!t.motion.side&&!!t.motion.in;
  /* Somewhere that suits the trick: which run, above which feature, and how fast you drop in. */
  function spot(t){
    const m=t.motion, big=sum(m), sw=!!m.sw||m.kind==='switch';
    if(m.kind==='skin')return null; // uphill, and there is no uphill in the game
    if(m.kind==='pipe')return {run:'superpipe',name:'Superpipe',back:8,v:11,where:'the superpipe'};
    if(m.kind==='jump')return big>=900?{run:'laps',name:'Large table',back:46,v:19,sw,where:'the large jump'}:big>=540?{run:'laps',name:'Medium table',back:40,v:15,sw,where:'the medium jump'}:{run:'academy',name:'Practice jump',back:42,v:12.5,sw,where:'the small practice jump'};
    /* The game tells a snowboard's slides apart by the side you come from, so those start beside the rail and already point across it. The long rail
       leaves time to settle over one end of the board, and then the other. */
    const from=angled(t)?{back:16,x:-2.25*m.side,turn:Math.atan2(2.05*m.side,23)}:{back:24};
    if(m.stand||angled(t))return {run:'laps',name:'The long one',v:9,...from,where:'the long rail'};
    if(m.kind==='rail')return {run:'academy',name:m.box?'Practice box':'Practice rail',back:24,v:9,sw,where:m.box?'a low box':'a low rail'};
    if(m.kind==='bumps')return {run:'laps',name:'Rollers',back:24,v:6,where:'the rollers'};
    if(m.kind==='drop')return {run:'laps',name:'Step-down',back:36,v:12,where:'the step-down'};
    if(m.kind==='powder')return {run:'laps',s:398,x:-9,v:8,where:'the powder stash'};
    return {run:'academy',s:22,x:0,v:{wedge:4,slip:4,leaf:4,switch:6}[m.kind]||8,sw,where:'the academy slope'};
  }
  // For a machine: thumbs in the air, until the turning is done.
  function plan(t,dial){
    const m=t.motion, s=stick(m)||{x:0,y:0}, g=m.grab?reach(dial,m.grab):null;
    const roll=rolled(m);
    // A double with half a turn: let go early, and the flips finish by themselves.
    return {x:s.x,y:s.y,roll,brief:!!roll?.round&&Math.abs(m.spin)<360,spin:Math.abs(m.spin||0),flip:Math.abs(m.flip||0),grab:g};
  }
  // What stops a beginner going straight out to try it.
  const care=t=>t.level>=4?'Not one to teach yourself. Learn it with a qualified coach, on an air bag or a trampoline first.':
    ['jump','rail','pipe','drop'].includes(t.motion.kind)?'Take a freestyle lesson before your first go. Start on the smallest feature in the park, wear a helmet, look at it on foot and check the landing is clear.':
    t.level<=1?'Book a beginner lesson for your first days. An instructor will spot in minutes what takes days to find alone.':'A lesson helps here. Practise on a wide, gentle, quiet slope.';
  /* One or two words for a row, for the strip of controls in the lab. */
  const short=(t,part)=>({Approach:'Speed',Takeoff:'Pop','Load up':'Crouch',Rotation:t.motion.flip?t.motion.spin?'Flip and spin':'Flip':'Spin',Slide:'Balance',Landing:'Land','Do it':'Do it'})[part]||part;
  /* What is being pressed, as the names used in `do`. `p` is a rider, or a moment out of a recording. */
  const pressed=p=>{const air=p.surface==='air', in_=!!(p.held||p.low);return {push:p.gas>.3,brake:p.gas<-.25,left:p.move>.25,right:p.move<-.25,pop:in_,hold:in_,grab:air&&!!p.held&&p.sector!==null&&p.sector!==undefined};};
  /* ---------- did it count? ----------
     `call` is what the game calls the trick when the 3D rider does it, and `feat` the last thing you landed (freeride.js). Riding into it in a press,
     how a slide unwinds by itself and grabs you add yourself don't matter. */
  const LOOSE=/ butter$|^Locked in$|^Ride-on$/;
  function wanted(t,call){
    const m=t.motion, parts=String(call||'').replace(/Tweaked /g,'').split(' · ').filter(x=>x&&!LOOSE.test(x));
    return parts.filter((x,i)=>m.kind==='rail'?!/(Left|Right) 90° off$/.test(x):!(i&&parts[0].includes('°')&&!t.name.toLowerCase().includes(x.toLowerCase())));
  }
  const named=feat=>String(feat?.name||'').replace(/Tweaked /g,'').split(/ · | to /);
  // The tips show a regular rider. The same thumbs on a goofy one give the other side's name.
  const turned=s=>s.replace(/Frontside|Backside/g,x=>x==='Frontside'?'Backside':'Frontside');
  const landed=(t,call,feat,goofy)=>{const got=named(goofy?{name:turned(String(feat?.name||''))}:feat);return wanted(t,call).every(x=>got.includes(x));};
  // Tricks that end in a landing, so the lab can tell whether you did it.
  // The game gives a slide the same name whether the flat part came first or last, so those are for you to judge.
  const judged=t=>!(t.motion.stand||[]).includes(0)&&['jump','flat','pipe','rail','drop'].includes(t.motion.kind);
  return {steps,spot,plan,care,reach,rolled,short,pressed,wanted,landed,judged};
})();
if(typeof module!=='undefined')module.exports=HOWTO;
