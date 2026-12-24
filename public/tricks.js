/* Trick and technique library. No DOM in here.
   id | discipline | level 1-5 | name | needs (ids) | motion | how (; between steps) | common fix
   motion: kind then key=value, played by rider.js. Kinds: jump rail drop carve short gates wedge slip leaf stop switch flat butter bumps powder skin
   Keys: spin, flip, cork (degrees), grab, in, out (rail spins), box=1, sw=1 (start switch), amp, freq */
const TRICKS = (() => {
  const DISC = { base: 'Basics', park: 'Park', carve: 'Carving and slalom', mogul: 'Moguls', powder: 'Powder and backcountry' };
  const LEVELS = ['', 'First days', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const NOTE = {
    flip: 'Learn this with a coach on a trampoline or airbag before snow.',
    bc: 'Off-piste: take an avalanche course, carry beacon, shovel and probe, and go with trained partners.',
    drop: 'Check the landing on foot first, and have someone watching.'
  };
  const text = { ski: `
wedge|base|1|Wedge stop||wedge|Tips together, tails apart;Push your heels out evenly;Look ahead, not at your skis|Leaning back makes the skis run. Press your shins into the boots.
wedgeturn|base|1|Wedge turn|wedge|wedge amp=2.2 freq=1.5|Hold a small wedge;Press the left foot to go right;Then press the right to go left|If you spin around, make the wedge smaller.
slip|base|2|Sideslip|wedgeturn|slip|Stand across the hill;Flatten both skis to slide;Tip them uphill to stop|Keep your chest facing down the hill.
parallel|base|2|Parallel turn|wedgeturn|carve amp=2.4 freq=1.5|Start with weight on the outside ski;Roll both knees into the turn;Finish across the hill|Keep the inside ski light and guide it parallel.
stop|base|2|Hockey stop|slip|stop|Rise up tall;Turn both feet sideways together;Sink and press the edges in|Keep your upper body facing downhill.
switch|base|3|Ski switch|parallel|switch amp=1.6 freq=1.5|Look over one shoulder;Keep feet wide and shins loaded;Make small turns, then swap shoulders|Never drop your eyes. You need to see who’s below.
flat180|base|3|180 on snow|switch|flat spin=180|Rise up to take weight off;Turn head and hips together;Settle into switch|Catching an edge? Keep the skis flatter as you turn.
flat360|base|3|360 on snow|flat180|flat spin=360|Pick gentle, smooth snow;Keep flat skis and turn slowly;Lead with your eyes all the way|Stalling halfway means your head stopped turning.
pop|park|2|Straight air|parallel|jump|Come in with bent knees;Stand up off the lip;Land on both feet and bend|Arms swinging up tips you back. Keep hands in front.
safety|park|3|Safety grab|pop|jump grab=safety|Get a clean pop first;Pull your knees to your chest;Grab outside the ski, under the boot|Bring the ski to your hand. Don’t reach down for it.
mute|park|3|Mute grab|safety|jump grab=mute|Pull knees up and cross the skis a little;Reach across to the other ski;Hold in front of the boot|Hold until you see the landing.
180|park|3|180|pop,switch|jump spin=180|Set the spin with your shoulders at the lip;Look at your takeoff;Land switch, feet wide|Look uphill until you’ve ridden away.
sw180|park|3|Switch 180|180|jump spin=180 sw=1|Ride in switch, looking downhill;Pop evenly off both feet;Turn and land forward|Going off one edge makes you drift. Keep skis flat.
360|park|3|360|180|jump spin=360|Wind up a little before the lip;Pop first, then turn your head and shoulders;Spot the landing past halfway|Spinning before you leave the lip costs you height.
360safety|park|4|360 safety|360,safety|jump spin=360 grab=safety|Pop and start the 360;Grab before halfway;Let go as you spot the landing|If it slows down, tuck tighter and keep your head turning.
540|park|4|540|360|jump spin=540|Same takeoff as a 360, a bit stronger;Stay tight and keep looking round;Land switch|Over-rotating? Open your arms early.
sw540|park|4|Switch 540|sw180,540|jump spin=540 sw=1|Come in switch with speed;Pop off flat skis;Look round your shoulder to the landing|Set the spin late. The lip comes up fast.
720|park|5|720|540|jump spin=720 grab=mute|Take more air, not more force;Get the grab early;Spot the landing twice|Do it on a jump where a 540 feels slow.
900|park|5|900|720|jump spin=900 grab=safety|Commit fully at the lip;Stay small through the grab;Land switch|If the 720 isn’t automatic, wait.
backflip|park|5|Backflip|360|jump flip=-360|Pop straight up, hips forward;Pull your knees in;Find the snow and open up|Throwing your head back kills the pop.
cork7|park|5|Cork 720|720|jump spin=720 cork=55 grab=safety|Dip one shoulder as you pop;Stay off-axis through the grab;Come upright to land|Learn it as a flat 720 first.
box|park|2|Straight box|parallel|rail in=0 out=0 box=1|Line up straight;Keep skis flat and feet apart;Look at the end|Don’t turn or edge on it. Edges slip on plastic.
slide|park|3|Sideways box slide|box|rail in=90 out=-90 box=1|Small hop, turn your feet sideways;Feet wide, weight in the middle;Look at the end, turn forward to finish|Falling uphill? Lean your weight further over the box.
swap|park|5|Front swap|rail,swout|rail in=90 swap=-180 out=90|Start in a stable sideways slide;Watch the tips pass through downhill as the feet switch;Regain the slide before exiting|Study the second contact with a coach before trying a swap.
pretz|park|5|Swap to pretzel 270 off|swap,270out|rail in=90 swap=180 out=-270|Start with a sideways slide;Switch lead feet through a blind 180;Reverse the rotation for the 270 exit|Watch the change in direction. Study with a park coach.
double-swap|park|5|Double swap to 270 off|swap,270out|rail in=90 swap=-180 second=180 out=270|Establish the first slide;Notice the separate contacts between swaps;Track the final 270 to forward|A diagram only. Have a coach assess feature length and progression.
rail|park|3|Rail slide|slide|rail in=90 out=-90|Start on a low, wide rail;Land with it under both feet;Stay square and still|Build consistency on a wide box first. Ask a park coach to check your approach.
swout|park|4|Slide, switch out|rail,switch|rail in=90 out=90|Slide sideways as normal;Turn your head to the tail side;Hop off backwards|Wait for the end of the rail before you turn.
270out|park|4|270 off|swout,360|rail in=90 out=270|Wind your shoulders against the slide;Pop off the end;Turn your head and follow it round|Not getting round? Wind up a bit earlier.
270on|park|4|270 on|rail,360|rail in=270 out=-90|Pop and look back over your shoulder;See the rail before your feet land;Land wide and square|Learn it on a wide box first.
sw270on|park|5|Switch 270 on|270on,sw180|rail in=270 out=90 sw=1|Come in switch, slightly to the side;Pop up, not across;Lock on with both feet|If you land past the rail, start with less spin.
450out|park|5|450 off|270out,540|rail in=90 out=450|Set the wind-up mid-rail;Pop hard off the end;Stay tight and spot the snow|Review the rotation and available airtime with a park coach.
short|carve|3|Short turns|parallel|short|Keep your chest facing down the hill;Quick feet, steady rhythm;Plant the pole for each turn|Skidding fast? Finish each turn more.
carve|carve|3|Carved turn|parallel|carve amp=3 freq=1.5|Roll your ankles, then your knees;Let the ski bend and turn you;Leave two thin lines in the snow|A smeared track means you’re twisting your feet.
highcarve|carve|4|High-edge carve|carve|carve amp=4 freq=1.5 hard=1|Build pressure early on the outside ski;Drop your hip inside;Keep shoulders level|If the ski washes out, move your weight forward.
gates|carve|4|Slalom gates|short|gates|Look two gates ahead;Start the turn above the gate;Keep hands forward|Late? Turn earlier, not harder.
gs|carve|5|Giant slalom line|highcarve,gates|gates amp=3.4 freq=1|Take the high line in;Finish the turn before the gate falls away;Stay low between turns|Speed comes from clean edges, not from tucking.
bumpslip|mogul|2|Sideslip the bumps|slip|slip bumps=1|Slide down the side of a bump;Stop on top;Pick the next one|Stay balanced over your feet, not the hill.
bumpturn|mogul|3|Turn on top|parallel,bumpslip|bumps amp=1.4 freq=2|Turn where the bump lifts you;Slide down the back;Set up for the next|Hands dropping behind you throws you back.
absorb|mogul|4|Absorb the bump|bumpturn|bumps amp=1 freq=3|Let your knees come up at the top;Push your feet down the back;Keep your head level|Reach your feet down before the next bump arrives.
zipper|mogul|5|Zipper line|absorb,short|bumps amp=.5 freq=4|Pick a straight line of troughs;Quick feet, still body;Look three bumps ahead|Slow down with your feet on the back of each bump.
powturn|powder|3|Powder turn|parallel|powder amp=2.2 freq=1.5|Even weight on both skis;Sink and rise in a rhythm;Finish the turn at a speed you control|Tips diving? Stay centred. Don’t sit back hard.
trees|powder|4|Tree run|powturn,short|powder amp=2 freq=2 trees=1|Look at the gaps, never the trees;Keep speed low;Always ski with a partner in sight|Stop often. Tree wells are a real danger.|bc
drop|powder|4|Cliff drop|pop,powturn|drop|Start with one you could jump off;Roll off, knees up;Land centred in soft snow|Looking down tips you over. Look out ahead.|drop
skin|powder|3|Skin uphill|parallel|skin|Slide each ski, don’t lift it;Stand tall over your feet;Set a pace you can talk at|Slipping back? Press through the heel and shorten your step.|bc
steep|powder|5|Steep jump turn|short,drop|short amp=.7 freq=2 hop=1|Plant the pole downhill;Hop both skis round together;Land on edges and stop|Practise on an easy pitch until it’s automatic.|bc`,
  board: `
b-skate|base|1|Skate and glide||switch still=1|Strap in your front foot;Push with your back foot;Rest it on the pad and glide|Look where you’re going, not at the board.
b-heel|base|1|Heel sideslip|b-skate|slip|Face downhill, knees bent;Lift your toes to brake;Ease them to slide|Sitting back slips you out. Stand over the board.
b-toe|base|1|Toe sideslip|b-heel|slip toe=1|Face uphill, shins into the boots;Press your toes to brake;Ease off to slide|Catching a heel edge? Keep a little more toe pressure.
b-leaf|base|2|Falling leaf|b-heel|leaf|Sideslip on one edge;Lean to one foot to drift that way;Then drift back|Turn your head first and the board follows.
b-turn|base|2|Linked turns|b-leaf,b-toe|carve amp=2.6 freq=1.5|Weight on the front foot;Let the board point downhill;Roll onto the new edge|Leaning back stops the board from turning.
b-stop|base|2|Quick stop|b-turn|stop|Rise up to go light;Swing the board across;Sink onto the edge|Use both feet, not just the back one.
b-switch|base|3|Ride switch|b-turn|switch amp=1.8 freq=1.5|Start on an easy run;Lead with your other shoulder;Relearn slow turns|It feels like day one. That’s normal.
b-flat180|base|3|180 on snow|b-switch|flat spin=180|Ride almost flat;Turn head and shoulders;Slide the back foot round|Keep off the downhill edge.
b-ollie|park|2|Ollie|b-turn|flat pop=1|Shift onto your back foot;Lift the front, then spring;Level out and land soft|Watch whether the nose lifts before the tail.
b-air|park|2|Straight air|b-ollie|jump|Flat board up the lip;Stand up as you leave;Land with bent knees|Edging on the lip sends you sideways.
b-indy|park|3|Indy|b-air|jump grab=indy|Pop, then pull your knees up;Back hand between your feet;Toe-side edge|Bring the board up to your hand.
b-melon|park|3|Melon|b-air|jump grab=melon|Pull your knees up;Front hand behind your front knee;Heel-side edge|Stay over the board as you reach.
b-method|park|4|Method|b-melon|jump grab=method|Grab melon;Arch and pull the board up behind you;Bring it back under to land|Do it big or it looks like a melon.
b-fs180|park|3|Frontside 180|b-air,b-switch|jump spin=180|Open your chest downhill;Look at the landing all the way;Land switch|The board trails you. Let your shoulders lead.
b-bs180|park|3|Backside 180|b-fs180|jump spin=-180|Turn your back downhill;Look at your takeoff;Land switch, soft|Blind landing. Bend more than you think.
b-fs360|park|4|Frontside 360|b-fs180|jump spin=360|Small wind-up on the way in;Leave off a light heel edge;Look over your front shoulder|Spinning on the lip makes you slide out.
b-bs360|park|4|Backside 360|b-bs180|jump spin=-360 grab=indy|Leave off a light toe edge;Look over your back shoulder;Spot, then land on both feet|If you come up short, keep your head turning.
b-540|park|4|Frontside 540|b-fs360|jump spin=540 grab=indy|Same setup as a 360, more pop;Grab early and stay small;Land switch|Open up to slow the spin.
b-720|park|5|Backside 720|b-bs360,b-540|jump spin=-720 grab=mute|Use a jump with real airtime;Head first, hold the grab;Spot late, land flat|Get the 540 automatic first.
b-backflip|park|5|Backflip|b-bs360|jump flip=-360|Pop up, weight to the back foot;Knees in, look for the snow;Open up to land|A slow, high pop beats a hard throw.
b-5050|park|2|50-50 box|b-turn|rail in=0 out=0 box=1|Line up straight;Board flat, knees bent;Look at the end|Any edge pressure will slide you off.
b-board|park|3|Boardslide|b-5050,b-flat180|rail in=90 out=-90 box=1|Turn 90 as you hop on;Box between your feet;Turn back at the end|Check for a flat base and hips over the centre of the box.
b-lip|park|4|Lipslide|b-board|rail in=-90 out=90 side=1|Come in alongside;Swing your tail over the rail;Land flat and centred|Carry enough speed to reach the end.
b-press|park|3|Nose press|b-5050|butter press=1|Shift your hips over your front foot;Straighten the back leg;Hold it, then level out|Move your hips, not only your shoulders.
b-butter|park|3|Butter 180|b-press|butter spin=180|Press the nose;Wind up and swing the tail round;Land switch|Keep the edge light so it can slide.
b-270on|park|5|270 on|b-lip,b-fs360|rail in=270 out=-90|Pop and look over your shoulder;Spot the rail;Land with it between your feet|Start on a wide, low box.
b-270out|park|4|270 off|b-board,b-fs360|rail in=90 out=270|Wind up against the slide;Pop off the end;Follow your head round|Wait until you’re at the end.
b-carve|carve|3|Carved turn|b-turn|carve amp=3 freq=1.5|Tip the board, don’t twist it;Bend into the turn;Leave one thin line|Chatter means your back leg is stiff.
b-hard|carve|4|Laid-out carve|b-carve|carve amp=4 freq=1.5 hard=1|Build speed on a wide, empty run;Drop low over the edge;Drive your knees through|Look up the hill for others before you go wide.
b-gates|carve|5|Race gates|b-hard|gates|Look two gates ahead;Change edge early;Stay low between turns|Take a rounder line if you’re late.
b-bumps|mogul|4|Ride the bumps|b-turn,b-carve|bumps amp=1.4 freq=2|Turn on top of the bump;Let your legs fold;Look two bumps ahead|Stay centred, never on the back foot.
b-pow|powder|3|Powder turn|b-turn|powder amp=2.4 freq=1.5|Set your stance back a little;Keep the nose up;Wide, smooth turns|Stopping gets you stuck. Keep some speed.
b-trees|powder|4|Tree run|b-pow|powder amp=2 freq=2 trees=1|Look at the gaps;Keep speed low;Stay in sight of your partner|Stop above the trees, not below them.|bc
b-drop|powder|4|Cliff drop|b-air,b-pow|drop|Start small;Ride off flat, knees up;Land on both feet in soft snow|Look out at the landing, not down.|drop
b-split|powder|3|Splitboard uphill|b-pow|skin|Split the board and fit the skins;Slide each side, don’t lift;Take wide, easy corners|Practise the changeover at home first.|bc` };

  const parseMotion = s => { const [kind, ...kv] = s.split(' '), m = { kind }; kv.forEach(p => { const [k, v] = p.split('='); m[k] = isNaN(v) ? v : +v; }); return m; };
  const all = Object.entries(text).flatMap(([sport, t]) => t.trim().split('\n').map(l => {
    const [id, disc, level, name, needs, motion, how, fix, note] = l.split('|'), m = parseMotion(motion);
    return { id, sport, disc, level: +level, name, needs: needs ? needs.split(',') : [], motion: m, how: how.split(';'), fix, note: note ? NOTE[note] : m.flip || m.cork ? NOTE.flip : '' };
  }));
  // Positive yaw means left for skiers. Snowboard yaw is mirrored in rider.js
  // for goofy stance. "side" is the rail's position relative to the rider.
  const add=(id,name,sport,level,needs,motion,how,fix,aliases='')=>all.push({
    id,name,sport,level,needs,motion,how,fix,aliases,disc:'park',
    note:motion.flip||motion.cork?NOTE.flip:''
  });
  const lookup=id=>all.find(t=>t.id===id);
  for(const [id,name,grab,detail,pose] of [
    ['japan','Japan grab','japan','Opposite hand reaches under the bent knee to the inside edge of the other ski.','One leg extends as the other folds back.'],
    ['blunt','Blunt grab','blunt','The hand goes all the way to the end of the same-side ski tail.','Look for the very end of the tail, farther back than a safety grab.']
  ]) add(id,name,'ski',4,['safety'],{kind:'jump',grab},
    ['Watch the takeoff from the side.',pose,detail],pose,grab==='blunt'?'true tail tail grab':'opposite hand');
  // id | name | grab | level | needs | legs | hand | other names
  for(const [id,name,grab,level,needs,legs,hand,aliases] of `
eagle|Spread eagle|eagle|2|pop|Legs swing straight out to the sides.|Arms wide, chest up. Snap the feet back under you to land.|no grab
daffy|Daffy|daffy|3|eagle|One leg kicks forward and the other back, like a big stride.|Both knees stay long. Scissor back to level before landing.|no grab
seaman|Screamin’ seaman|seaman|4|daffy|Each ski crosses to the other side of the body.|Uncross the way you went in, tips and tails clear, before landing.|screaming seaman crossed
genie|Genie|genie|5|seaman,mute|Legs cross as in a screamin’ seaman.|The hand reaches across to the crossed ski and holds it there.|crossed grab
nosegrab|Nose grab|nose|4|safety|Tips come up while the legs stay fairly long.|Same-side hand takes the front tip.|tip
truck|Truck driver|truck|5|nosegrab|Both tips come up together.|Each hand holds its own tip, like a steering wheel.|double nose dub nose
critical|Critical grab|critical|4|mute|Knees up, skis uncrossed.|Reach across to the inside edge of the other ski, in front of the boot.|crit
tailgrab|Tail grab|tail|4|safety|Bend one knee so the tail rises behind you.|Same-side hand takes the outside edge near the tail.|tails
dubtail|Double tail|dubtail|5|tailgrab|Both knees fold back together.|Each hand takes its own tail.|dub tail
dubblunt|Double blunt|dubblunt|5|blunt,dubtail|Both skis point almost straight down.|Each hand goes to the very end of its own tail.|dub blunt
cuban|Cuban|cuban|5|blunt|The far ski swings its tail across behind you.|Opposite hand takes the end of that tail, skis uncrossed.|opposite blunt opp
stale|Stalefish|stale|5|mute|Turn the legs sideways, tails to one side.|Opposite hand reaches behind you to the outside edge, behind the boot.|stale
liukang|Liu Kang|liukang|5|safety|One leg kicks out long while the other folds under you.|Same-side hand holds the folded ski under the boot.|lui kang bicycle kick
octo|Octograb|octo|5|genie|Skis cross in the air.|One hand takes a tip and the other takes the opposite ski’s tail.|octopus`.trim().split('\n').map(l=>l.split('|')))
    add(id,name,'ski',+level,needs.split(','),{kind:'jump',grab},['Pop evenly and get your height first.',legs,hand],'Bring the skis to your hands. Folding down to reach them tips you off balance.',aliases);
  for(const [id,name,grab,level,needs,body,hand] of `
b-nose|Nose grab|nose|3|b-indy|Suck the front knee up and let the back leg extend.|Front hand takes the tip of the nose.
b-tailgrab|Tail grab|tail|3|b-indy|Suck the back knee up and let the front leg extend.|Back hand takes the tip of the tail.
b-stale|Stalefish|stale|4|b-melon|Knees up, chest open.|Back hand reaches behind the back knee to the heel edge.
b-crail|Crail|crail|4|b-nose|Bring the nose up across your body.|Back hand takes the toe edge near the front foot or nose.
b-rocket|Rocket|rocket|4|b-nose|Front knee to the chest, back leg long.|Both hands take the nose.`.trim().split('\n').map(l=>l.split('|')))
    add(id,name,'board',+level,needs.split(','),{kind:'jump',grab},['Pop off flat and get your height first.',body,hand],'Bring the board up to your hand instead of folding down.');
  for(const [id,name,axis] of [['misty5','Misty 540',{spin:180,flip:360}],['cork5','Cork 540',{spin:540,cork:62}],['bio5','Bio 540',{spin:540,cork:-62}],['rodeo5','Rodeo 540',{spin:180,flip:-360}],['flat5','Flatspin 540',{spin:180,flip:-360,over:1}],['dub10','Double cork 1080',{spin:360,flip:-720}]]){
    const cue={misty5:'A front flip over one shoulder with a half spin. Feet pass over your head.',cork5:'The body lies back and dips one shoulder while it spins. Your head stays above your feet.',bio5:'The forward version of a cork: chest dips toward the landing while you spin, without going over.',
      rodeo5:'A backflip over one shoulder with a half spin. Feet pass over your head.',flat5:'Like a rodeo, but you go over the side, so the feet pass over a shoulder.',dub10:'Two backward inversions with a full spin, over the same shoulder.'}[id];
    add(id,name,'ski',5,['540'],{kind:'jump',...axis},['Study the takeoff angle.',cue,id==='dub10'?'Three turns in all finish forward.':'One and a half turns finish switch.'],cue,name.split(' ')[0]+' '+(id==='dub10'?10:5));
  }
  add('sw360','Switch 360','ski',4,['sw180','360'],{kind:'jump',spin:360,sw:1},
    ['Start backwards.','Track one complete turn from takeoff.','Finish backwards.'],'Use the tips to tell switch from forward.');
  for (const t of all.slice().filter(t=>t.sport==='ski' && t.motion.spin>0 && t.motion.kind==='jump')){
    const title=t.name.replace(/^Switch /,'');
    const prefix=t.motion.sw?'Switch ':'';
    t.aliases=[t.name,t.aliases||'','left spin','left '+t.motion.spin].join(' ');
    t.name=prefix+'Left '+title;
    add(t.id+'-right',prefix+'Right '+title,'ski',t.level,t.needs,{...t.motion,spin:-t.motion.spin},t.how,t.fix,
      t.aliases.replaceAll('left','right'));
  }
  for(const side of [1,-1]){
    const pos=side===1?'left':'right';
    for(const lip of [false,true]){
      const yaw=side*(lip?-90:90);
      const desc=lip?'Tails cross first. The tips turn away from the rail.':'Tips cross first. The skis turn toward the rail.';
      add((lip?'lip-':'rail-')+pos,(lip?'Lipslide':'Railslide')+' · rail on '+pos,'ski',lip?4:3,[lip?'rail':'slide'],
        {kind:'rail',side,in:yaw,out:-yaw},
        ['The rail is on the skier’s '+pos+'.',desc,'Watch the skis turn forward off the end.'],desc,
        (yaw>0?'left':'right')+' 90 '+(lip?'lip slide tails':'rail slide tips'));
    }
    const face=side===1?'Backside':'Frontside', short=side===1?'bs':'fs';
    for(const [key,title,yaw,level] of [['50','50-50',0,3],['boardslide','boardslide',side*90,3],['lipslide','lipslide',-side*90,4]]){
      const crossing=yaw===0?'The board stays parallel to the rail.':key==='boardslide'?'The lead foot crosses the rail first.':'The rear foot crosses the rail first.';
      add('b-'+short+'-'+key,face+' '+title,'board',level,[key==='50'?'b-5050':'b-board'],
        {kind:'rail',side,in:yaw,out:-yaw},[face+' approach. The rail is on the '+(side===1?'heel':'toe')+' side.',crossing,'The board realigns with travel on exit.'],crossing,
        short+' '+title+' '+(yaw===0?'5050 fifty fifty':key==='boardslide'?'board slide':'lip slide'));
    }
  }
  add('blind-swap','Blind swap','ski',5,['rail','swout'],{kind:'rail',in:90,swap:180,out:90},
    ['Start across the feature.','The tails pass through downhill during the 180.','Look for the new leading foot before exit.'],'A blind swap turns the back through the direction of travel.','back swap backside switch up');
  add('kfed','K-Fed','ski',5,['swap','270out'],{kind:'rail',in:90,swap:-180,out:270},
    ['Start in a sideways slide.','The tips pass through downhill in a front swap.','Reverse into a backside 270 off.'],'Compare the direction of the switch-up and the exit.','k fed kfed front swap back 270 out');
  for(const [id,angle] of [['b-switch-fs180',-180],['b-switch-bs180',180],['b-switch-fs360',-360],['b-switch-bs360',360]]){
    const n=Math.abs(angle);
    add(id,'Switch '+(angle<0?'frontside ':'backside ')+n,'board',n===180?3:4,['b-switch',n===180?'b-fs180':'b-fs360'],{kind:'jump',sw:1,spin:angle},
      ['Start with the other foot leading.',angle<0?'Chest turns through downhill first.':'Back turns through downhill first.',n===180?'Return to normal stance.':'Finish switch.'],'Compare the leading foot at takeoff and landing.',angle<0?'cab '+n+' switch fs':'switch bs');
  }

  const byId = Object.fromEntries(all.map(t => [t.id, t]));

  /* What a trick builds. Points go up with level. */
  const ATTR = ['Balance', 'Edges', 'Air', 'Spin', 'Rails', 'Terrain'];
  const builds = t => { const m = t.motion, o = {}, p = t.level;
    if (m.kind === 'jump') { o.Air = p; if (m.spin || m.flip) o.Spin = p; }
    else if (m.kind === 'rail') { o.Rails = p; if (m.swap || Math.max(Math.abs(m.in), Math.abs(m.out)) > 90) o.Spin = p; }
    else if (m.kind === 'drop') { o.Terrain = p; o.Air = p; }
    else if (['carve', 'short', 'gates', 'stop', 'slip', 'leaf'].includes(m.kind) && t.disc !== 'mogul') o.Edges = p;
    else if (['powder', 'bumps', 'skin'].includes(m.kind) || t.disc === 'mogul') o.Terrain = p;
    else { o.Balance = p; if (m.spin) o.Spin = p; }
    if (t.level <= 3 && t.disc === 'base') o.Balance = p; return o; };
  // status: 0 not yet, 1 learning, 2 landed. Learning counts a quarter.
  const attributes = (sport, status) => { const got = {}, max = {}; ATTR.forEach(a => got[a] = max[a] = 0);
    all.filter(t => t.sport === sport).forEach(t => Object.entries(builds(t)).forEach(([a, p]) => { max[a] += p; got[a] += p * [0, .25, 1][status[t.id] || 0]; }));
    return ATTR.map(a => [a, max[a] ? Math.round(got[a] / max[a] * 100) : 0]); };
  const core = (t, disc) => disc === 'all' || t.disc === disc || t.disc === 'base';
  // your level is the highest one where you've landed at least half of it and of every level below
  const levelOf = (sport, disc, status) => { let lv = 0;
    for (let l = 1; l <= 5; l++) { const ts = all.filter(t => t.sport === sport && t.level === l && core(t, disc)); if (!ts.length) continue; if (ts.filter(t => status[t.id] === 2).length * 2 < ts.length) break; lv = l; } return lv; };
  const next = (sport, disc, status, n = 3) => all.filter(t => t.sport === sport && core(t, disc) && status[t.id] !== 2 && t.needs.every(k => status[k] === 2))
    .sort((a, b) => (status[b.id] || 0) - (status[a.id] || 0) || a.level - b.level || (b.disc === disc) - (a.disc === disc)).slice(0, n);
  const path = (id, s = new Set()) => { byId[id].needs.forEach(k => path(k, s)); s.add(id); return [...s]; };
  return { DISC, LEVELS, ATTR, all, byId, builds, attributes, levelOf, next, path };
})();
if (typeof module !== 'undefined') module.exports = TRICKS;

