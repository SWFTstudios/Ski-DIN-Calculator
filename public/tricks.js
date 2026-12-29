/* Trick and technique library. No DOM in here.
   id | discipline | level 1-5 | name | needs (ids) | motion | how (; between steps) | common fix
   motion: kind then key=value, played by rider.js. Kinds: jump rail drop carve short gates wedge slip leaf stop switch flat butter bumps powder skin pipe
   Keys: spin, flip, cork (degrees), grab, in, out (rail spins), box=1, sw=1 (start switch), amp, freq.
   flip and cork are as the rider feels them: minus is backwards. across=1 turns a board across while it goes over, chest down the hill. dir gives a flip with no spin a shoulder to go over. */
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
b-backflip|park|5|Backflip|b-bs360|jump flip=-360 across=1|Pop and turn the board across, chest down the hill;Head back and go over your heels;Turn the board straight again to land|Turn the hips first. Half turned, it becomes a rodeo.
b-5050|park|2|50-50 box|b-turn|rail in=0 out=0 box=1|Line up straight;Board flat, knees bent;Look at the end|Any edge pressure will slide you off.
b-board|park|3|Boardslide|b-5050,b-flat180|rail in=90 out=-90 box=1|Turn 90 as you hop on;Box between your feet;Turn back at the end|Check for a flat base and hips over the centre of the box.
b-lip|park|4|Lipslide|b-board|rail in=-90 out=90 side=1 clip=b-lipslide-back|Come in alongside;Swing your tail over the rail;Land flat and centred|Carry enough speed to reach the end.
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
    id,name,sport,level,needs,motion,how,fix,aliases,disc:'park',more,
    note:motion.flip||motion.cork?NOTE.flip:''
  });
  let more=false; // true while adding tricks that never hold a level back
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
scratch|Backscratcher|scratch|4|daffy|Both knees bend and the heels come up behind you, so the tips point down at the snow.|One arm high for balance. Swing the feet back under you early, before the tips can touch.|back scratcher no grab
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
octo|Octograb|octo|5|genie|Skis cross in the air.|Each hand holds its own ski: one in front of the boot, the other up at the tail.|octopus`.trim().split('\n').map(l=>l.split('|')))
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
  /* The rest of the spin list. `more` marks tricks that can add to your level and attributes but never hold them back. */
  const later=[], turned=n=>(n/360)+(n===360?' turn':' turns');
  more=true;lookup('scratch').more=true;
  add('zero','Zero spin','ski',3,['pop','switch'],{kind:'jump',sw:1},['Come in switch, looking over one shoulder.','Pop evenly and keep the skis pointing the same way.','Land switch, still looking downhill.'],'Resist the urge to turn. Quiet shoulders keep it at zero.','switch straight air switch zero 0 spin');
  const upright=(id,n,needs,sw)=>add(id,(sw?'Switch ':'')+n,'ski',5,needs,{kind:'jump',spin:n,...(sw?{sw:1}:{})},
    [sw?'Come in switch with speed.':'Use a jump with real airtime.','Head and shoulders first, then stay small for '+turned(n)+'.',(n/180+(sw?1:0))%2?'Spot late and land switch.':'Spot late and land forward.'],'Get the spin below it automatic first.');
  upright('1080',1080,['900']);upright('sw720',720,['sw540','720'],1);upright('sw900',900,['sw720','900'],1);upright('sw1080',1080,['sw900','1080'],1);
  const tilted={
    Cork:['Lie back over one shoulder as you leave the lip. Your head stays above your feet.',n=>({spin:n,cork:62}),[['cork9',900,'cork7'],['cork10',1080,'cork9'],['swcork5',540,'cork5',1],['swcork7',720,'cork7',1],['swcork9',900,'cork9',1]]],
    Bio:['Dip the chest forward over one shoulder and spin on that tilt.',n=>({spin:n,cork:-62}),[['bio7',720,'bio5'],['bio9',900,'bio7']]],
    Misty:['A front flip over one shoulder with the spin wrapped into it. Feet pass over your head once.',n=>({spin:n-360,flip:360}),[['misty7',720,'misty5'],['misty9',900,'misty7'],['swmisty5',540,'misty5',1],['swmisty7',720,'misty7',1]]],
    Rodeo:['A backflip over one shoulder with the spin wrapped into it. Feet pass over your head once.',n=>({spin:n-360,flip:-360}),[['rodeo7',720,'rodeo5']]],
    Flatspin:['Go back and over the side. Your body lies flat to the snow while it turns.',n=>({spin:n-360,flip:-360,over:1,...(n===360?{dir:1}:{})}),[['flat3',360,'360'],['flat7',720,'flat5'],['swflat5',540,'flat5',1]]]
  };
  for(const [style,[cue,motion,list]] of Object.entries(tilted))for(const [id,n,need,sw] of list)
    add(id,(sw?'Switch ':'')+style+' '+n,'ski',5,[need],{kind:'jump',...motion(n),...(sw?{sw:1}:{})},['Study the takeoff angle.',cue,turned(n)+' in all, finishing '+((n/180+(sw?1:0))%2?'switch.':'forward.')],cue,style+' '+Math.floor(n/100));
  for(const [id,n,need] of [['flat180',180],['flat360',360]]){const t=lookup(id);add(id+'-right','Right '+t.name,'ski',t.level,t.needs,{kind:'flat',spin:-n},t.how,t.fix,'right '+n);t.name='Left '+t.name;}
  // Rails. "in" and "out" count from pointing down the rail.
  add('pretz2','Pretzel 270 off','ski',5,['270out'],{kind:'rail',in:90,out:-270},['Slide with your shoulders open to the end of the rail.','Pop and turn back the way you came on, past straight.','Three quarters of a turn, landing switch.'],'Turn back against the slide only once the skis are clear of the rail.','pretzel 2 out');
  add('450on','450 on','ski',5,['270on','540'],{kind:'rail',in:450,out:-90},['Pop early, before the rail.','Look all the way round and find the rail twice.','Land across it, over your feet.'],'Get the 270 on without looking for it first.','450 on');
  for(const id of ['270out','270on','sw270on','450out','450on','pretz2','swap','pretz','double-swap','blind-swap','kfed']){
    const make=()=>{const t=lookup(id);if(!t)return;const m={...t.motion};for(const k of ['in','out','swap','second'])if(m[k])m[k]=-m[k];
      const low=t.name.replace(/^(Front|Blind|Swap|Double|Pretzel)/,w=>w.toLowerCase()),right=t.name.startsWith('Switch ')?'Switch right '+t.name.slice(7):'Right '+low;
      add(id+'-right',right,'ski',t.level,t.needs,m,t.how,t.fix,(t.aliases||'')+' right');
      t.aliases=(t.aliases||'')+' '+t.name+' left';t.name=t.name.startsWith('Switch ')?'Switch left '+t.name.slice(7):'Left '+low;};
    if(lookup(id))make();else later.push(make);
  }
  // Alley-oops: up a halfpipe wall and round the uphill way.
  for(const [side,pos] of [[1,'left'],[-1,'right']])for(const n of [180,360,540]){
    const end=n===360?'switch':'forward', how=['Leave the lip and turn uphill, against the way you are travelling.','Chest and hips turn together. Knees up, hands in to keep it quick.','Land high on the wall, '+end+'.'];
    add('ao'+n+'-'+pos,'Alley-oop '+n+' · '+pos+' wall','ski',n===180?4:5,[n===180?'360':n===360?'ao180-'+pos:'ao360-'+pos],{kind:'pipe',spin:n,side,...(n===540?{grab:'mute'}:{})},how,'Carry the speed up the wall before you turn. Turning early leaves you short of the lip.','alleyoop alley oop ao halfpipe pipe '+pos+' uphill');
    const f=side===1?'Frontside':'Backside',k=side===1?'fs':'bs';
    add('b-'+k+'-ao'+n,f+' alley-oop '+n,'board',n===180?4:5,[n===180?'b-'+k+'360':'b-'+k+'-ao'+(n-180)],{kind:'pipe',spin:n,side,...(n===540?{grab:'indy'}:{})},how,'Carry the speed up the wall before you turn. Turning early leaves you short of the lip.','alleyoop alley oop ao halfpipe pipe uphill');
  }
  // Snowboard spins, frontside and backside.
  for(const [f,k,s] of [['Frontside','fs',1],['Backside','bs',-1]]){
    const plain={180:'b-'+k+'180',360:'b-'+k+'360',540:s>0?'b-540':'b-bs540',720:s<0?'b-720':'b-fs720',900:'b-'+k+'900',1080:'b-'+k+'1080'};
    for(const n of [540,720,900,1080])if(!lookup(plain[n]))
      add(plain[n],f+' '+n,'board',n===540?4:5,[plain[n-180]],{kind:'jump',spin:s*n,grab:s>0?'indy':'mute'},['Use a jump with real airtime.','Head first, grab early and stay small for '+turned(n)+'.',n/180%2?'Spot late and land switch.':'Spot late and land in your normal stance.'],'Get the spin below it automatic first.');
    for(const [style,id,n,m,cue] of [['cork','cork7',720,{spin:720*s,cork:62},'Lie back over one shoulder and spin on that tilt. Head stays above the board.'],['cork','cork9',900,{spin:900*s,cork:62},'Lie back over one shoulder and spin on that tilt. Head stays above the board.'],['misty','misty5',540,{spin:180*s,flip:360},'A front flip over one shoulder with a half spin.'],['rodeo','rodeo5',540,{spin:180*s,flip:-360},'A backflip over one shoulder with a half spin.'],['flatspin','flat5',540,{spin:180*s,flip:-360,over:1},'Go back and over the side, body flat to the snow.']])
      add('b-'+k+'-'+id,f+' '+style+' '+n,'board',5,[id==='cork9'?'b-'+k+'-cork7':plain[n]],{kind:'jump',...m},['Study the takeoff angle.',cue,turned(n)+' in all, finishing '+(n/180%2?'switch.':'in your normal stance.')],cue);
  }
  // Over the tail and the nose, like cartwheels. The backflip and front flip have the board turned across.
  add('b-wildcat','Wildcat','board',5,['b-bs360'],{kind:'jump',flip:-360},['Ride up straight, weight to the back foot.','Pop off the tail and go back over it like a cartwheel.','Look for the snow and open up.'],'A slow, high pop beats a hard throw.','over the tail cartwheel');
  add('b-tamedog','Tamedog','board',5,['b-press','b-air'],{kind:'jump',flip:360},['Ride up straight, weight to the front foot.','Spring hard off the nose and go over it.','Knees in, then reach for the snow.'],'Without a real spring off the nose you only dive.','tame dog over the nose cartwheel');
  add('b-frontflip','Front flip','board',5,['b-tamedog'],{kind:'jump',flip:360,across:1},['Pop and turn the board across, chest down the hill.','Tuck your chin and fold over your toes.','Turn the board straight again to land.'],'Pop up before you fold, or you go straight down.','frontflip over the toes');
  // Spins with a grab that the list above doesn't have yet. The loop below makes the other side of the ski ones.
  for(const [n,grab,name,level] of [[360,'mute','mute',4],[540,'mute','mute',5],[720,'japan','japan',5],[720,'tail','tail grab',5],[1080,'mute','mute',5]])
    add(n+grab,n+' '+name,'ski',level,[String(n),lookup(grab)?grab:'tailgrab'],{kind:'jump',spin:n,grab},['Pop first, then let your head and shoulders start the spin.','Pull your knees up to your hand and grab before halfway.','Let go to open up, and spot the landing.'],'If you can’t reach it, get smaller. Don’t fold down to the skis.',n+' '+grab);
  for(const [id,n,grab,level,needs] of [['b-fs180-indy',180,'indy',4,['b-fs180','b-indy']],['b-bs180-method',-180,'method',5,['b-bs180','b-method']],['b-fs360-indy',360,'indy',4,['b-fs360','b-indy']],['b-bs360-mute',-360,'mute',4,['b-bs360']],
    ['b-540-melon',540,'melon',5,['b-540','b-melon']],['b-bs720-melon',-720,'melon',5,['b-720','b-melon']],['b-fs900-tail',900,'tail',5,['b-fs900','b-tailgrab']]])
    add(id,(n>0?'Frontside ':'Backside ')+Math.abs(n)+' '+grab,'board',level,needs,{kind:'jump',spin:n,grab},['Pop off a clean edge and let your head and shoulders start the spin.','Pull the board up to your hand once you are in the air.','Let go to open up, and spot the landing.'],'Grab late rather than early. A hand down at the lip kills the pop.',(n>0?'fs ':'bs ')+Math.abs(n)+' '+grab);
  more=false;
  for (const t of all.slice().filter(t=>t.sport==='ski' && (t.motion.spin>0||t.motion.dir) && t.motion.kind==='jump')){
    const title=t.name.replace(/^Switch /,'');
    const prefix=t.motion.sw?'Switch ':'';
    t.aliases=[t.name,t.aliases||'','left spin','left '+t.motion.spin].join(' ');
    t.name=prefix+'Left '+title;more=!!t.more;
    add(t.id+'-right',prefix+'Right '+title,'ski',t.level,t.needs,{...t.motion,spin:-t.motion.spin,...(t.motion.dir?{dir:-1}:{})},t.how,t.fix,
      t.aliases.replaceAll('left','right'));
  }
  more=false;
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
        {kind:'rail',side,in:yaw,out:-yaw,...(yaw?{clip:'b-'+key+(key==='lipslide'?side>0?'-back':'':side<0?'-front':'')}:{})},[face+' approach. The rail is on the '+(side===1?'heel':'toe')+' side.',crossing,'The board realigns with travel on exit.'],crossing,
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

  more=true;
  /* Slides on one end of a snowboard, and one slide into the next. `stand` is where the weight goes on the rail: -1 the tail, 1 the nose, 0 the middle.
     `clip` is the same move in the motion library, which the 3D rider rides. id | name | level | needs | on | stand | other | how | common fix */
  for(const [id,name,level,needs,on,stand,other,how,fix] of `
rail-nose-press|Rail nose press|4|b-bs-50,b-press|0|1||Ride on straight and settle over both feet;Slide your hips over the front foot and let the tail lift;Level out before the end|Move your hips along the board. Leaning only your shoulders tips you off the side.
rail-tail-press|Rail tail press|4|b-bs-50,b-press|0|-1||Ride on straight and settle over both feet;Slide your hips over the back foot and let the nose lift;Level out before the end|Keep your shoulders in line with the rail, or the board starts to turn.
nose-tail-press|Nose press into tail press|5|b-rail-nose-press,b-rail-tail-press|0|1,-1||Start in a nose press;Move your hips slowly through the middle;Settle over the back foot|Go through the middle. Throwing yourself back makes the board jump.
tail-nose-press|Tail press into nose press|5|b-rail-nose-press,b-rail-tail-press|0|-1,1||Start in a tail press;Move your hips slowly through the middle;Settle over the front foot|Bring your hips forward first and let your shoulders follow.
press-boardslide|Tail press into boardslide|5|b-rail-tail-press,b-board|0|-1|swap=90|Hold a tail press along the rail;Pop a little off the tail;Turn a quarter and land with the rail between your feet|Level your shoulders before you pop, so you land flat.
noseslide|Noseslide|4|b-bs-boardslide|90|1||Get on as for a backside boardslide;Slide your hips over the front foot;Keep the board flat to the end|Stay flat on the base. A tipped board catches its edge.
blunt|Blunt slide|5|b-bs-boardslide,b-rail-tail-press|90|-1||Get on as for a backside boardslide, a little farther across;Sit your weight over the back foot;Let the nose come up and hold it|Get your weight back after the board is on the rail, not on the way there.
tailslide|Tailslide|4|b-bs-lipslide|-90|-1||Get on as for a backside lipslide;Slide your hips over the back foot;Keep the board flat to the end|Look at the end of the rail. Looking at your tail pulls your shoulder down.
noseblunt|Noseblunt slide|5|b-bs-lipslide,b-rail-nose-press|-90|1||Get on as for a backside lipslide, all the way across;Slide your hips over the front foot;Let the tail come up behind|Bend the front knee under you, or the board runs away from your feet.
blunt-boardslide|Blunt slide into boardslide|5|b-blunt|90|-1,0||Hold a blunt slide;Bring your hips back to the middle;Finish flat in a boardslide|Come up slowly, so the nose doesn’t slap down.
boardslide-blunt|Boardslide into blunt slide|5|b-blunt|90|0,-1||Settle into a quiet boardslide;Slide your hips over the back foot;Let the nose come up|Find the boardslide first. From a wobble there is nothing to push on.
blunt-noseslide|Blunt slide into noseslide|5|b-blunt,b-noseslide|90|-1,1||Hold a blunt slide;Move your hips through the middle;Settle over the front foot|Hips move, shoulders stay level.
noseslide-blunt|Noseslide into blunt slide|5|b-blunt,b-noseslide|90|1,-1||Hold a noseslide;Move your hips through the middle;Sit over the back foot|Hips move, shoulders stay level.
tailslide-noseblunt|Tailslide into noseblunt|5|b-tailslide,b-noseblunt|-90|-1,1||Hold a tailslide;Move your hips through the middle;Settle over the front foot|Hips move, shoulders stay level.
noseblunt-tailslide|Noseblunt into tailslide|5|b-tailslide,b-noseblunt|-90|1,-1||Hold a noseblunt;Move your hips through the middle;Settle over the back foot|Hips move, shoulders stay level.
noseblunt-lipslide|Noseblunt into lipslide|5|b-noseblunt|-90|1,0||Hold a noseblunt;Bring your hips back to the middle;Finish flat in a lipslide|Come back slowly, so the tail doesn’t slap down.
blunt-swap|Blunt slide, swap, tailslide|5|b-blunt,b-tailslide|90|-1,-1|swap=-180|Hold a blunt slide;Pop off the tail and turn half way round;Land across the rail and settle over the back foot|Pop up, not along the rail, and keep the board under you.
tailslide-swap|Tailslide, swap, noseslide|5|b-tailslide,b-noseslide|-90|-1,1|swap=180|Hold a tailslide;Pop off the tail and turn half way round;Land across the rail and settle over the front foot|Pop up, not along the rail, and keep the board under you.
blunt-270|Blunt slide, 270 off|5|b-blunt,b-270out|90|-1|out=270|Hold a blunt slide to the end;Pop off the tail and turn your head first;Three quarters of a turn, then land|Wait for the end. Turning early drops you beside the rail.`.trim().split('\n').map(l=>l.split('|'))){
    const extra=Object.fromEntries(other?[other.split('=')].map(([k,v])=>[k,+v]):[]);
    add('b-'+id,name,'board',+level,needs.split(','),{kind:'rail',in:+on,out:-on-(extra.swap||0)||0,...(+on?{side:1}:{}),stand:stand.split(',').map(Number),clip:'b-'+id,...extra},how.split(';'),fix,'jib press '+(+on?'slide':'50-50'));
  }
  later.forEach(f=>f());
  for(const [id,s] of [['b-270on',1],['b-270out',1]]){const t=lookup(id),m={...t.motion,in:-t.motion.in,out:-t.motion.out};add(id+'-bs','Backside '+t.name,'board',t.level,t.needs,m,t.how,t.fix,'bs');t.aliases=(t.aliases||'')+' '+t.name;t.name='Frontside '+t.name;}
  for(const [f,k,s] of [['frontside','fs',-1],['backside','bs',1]])for(const n of [540,720,900,1080])
    add('b-switch-'+k+n,'Switch '+f+' '+n,'board',5,['b-switch-'+k+(n-180)],{kind:'jump',sw:1,spin:s*n,grab:s<0?'indy':'mute'},['Come in switch with speed.','Head first, grab early and stay small for '+turned(n)+'.',n/180%2?'Land in your normal stance.':'Land switch.'],'Get the spin below it automatic first.',s<0?'cab '+n:'switch bs');

  // Tricks called in SLVSH matches. The matches and times are in docs/park-study.md. Search for "slvsh" to see them all.
  const small='If you can’t reach it, get smaller. Don’t fold down to the skis.', worn=hand=>hand.name.toLowerCase().replace(/^(mute|safety|blunt|japan) grab$/,'$1');
  for(const [base,grip] of [
    ['360','blunt'],['cork5','mute'],['cork5','blunt'],['cork7','blunt'],
    ['swcork5','blunt'],['swcork7','mute'],['sw720','nosegrab'],['sw540','nosegrab'],
    ['misty5','japan'],['flat3','japan'],['sw180','blunt'],['cork7','stale'],['b-fs720','b-nose']
  ])for(const side of lookup(base).sport==='ski'?['','-right']:['']){
    const turn=lookup(base+side),hand=lookup(grip);
    add(turn.id+'-'+grip,turn.name+' '+worn(hand),turn.sport,5,[turn.id,hand.id],{...turn.motion,grab:hand.motion.grab},
      [turn.how[0],hand.how[1],turn.how[2]],turn.sport==='ski'?small:hand.fix,'slvsh '+hand.motion.grab);
  }
  for(const d of [1,-1]){
    const side=d>0?'Left':'Right',suffix=d>0?'':'-right';
    add('cork3-safety'+suffix,side+' Cork 360 safety','ski',5,['360'+suffix,'safety'],{kind:'jump',spin:360*d,cork:55,grab:'safety'},
      ['Dip one shoulder as you pop','Pull your knees to your chest and grab','Come upright to land'],'Learn it as a flat 360 first.','slvsh corvatsch');
    add('dub9-safety'+suffix,side+' Double cork 900 safety','ski',5,['cork7'+suffix,'safety'],{kind:'jump',flip:-720,spin:180*d,grab:'safety'},
      ['Study the takeoff angle.','Go over twice with only half a spin, and hold the grab.','Open up and land switch.'],small,'slvsh corvatsch dub 9');
    add('swdub10-japan'+suffix,'Switch '+side+' Double cork 1080 japan','ski',5,['dub10'+suffix,'japan'],{kind:'jump',sw:1,flip:-720,spin:360*d,grab:'japan'},
      ['Come in switch with speed.','Go over the same shoulder twice, one leg long and the other folded back.','Open up and land switch.'],small,'slvsh corvatsch dub 10');
    add('270-swap'+suffix,side+' 270 on, front swap','ski',5,['270on'+suffix,'swap'+suffix],{kind:'rail',in:270*d,swap:180*d,out:-90*d},
      ['Turn 270 and land across the rail.','Hop and swap round the same way, tips past the front.','Settle again, then turn straight off the end.'],'Find a quiet slide before you swap.','slvsh');
  }
  add('b-switch-bs540-clean','Switch backside 540, no grab','board',5,['b-switch-bs360'],{kind:'jump',sw:1,spin:540},
    ['Come in switch with speed.','Head first, hands clear of the board and close to your body.','Land in your normal stance.'],'Get the spin below it automatic first.','slvsh switch bs');
  for(const id of ['sw900','bio7','sw1080','backflip','1080','safety']){const t=lookup(id);t.aliases=(t.aliases||'')+' slvsh corvatsch';}

  const byId = Object.fromEntries(all.map(t => [t.id, t]));

  /* What a trick builds. Points go up with level. */
  const ATTR = ['Balance', 'Edges', 'Air', 'Spin', 'Rails', 'Terrain'];
  const builds = t => { const m = t.motion, o = {}, p = t.level;
    if (m.kind === 'jump' || m.kind === 'pipe') { o.Air = p; if (m.spin || m.flip) o.Spin = p; }
    else if (m.kind === 'rail') { o.Rails = p; if (m.swap || Math.max(Math.abs(m.in), Math.abs(m.out)) > 90) o.Spin = p; }
    else if (m.kind === 'drop') { o.Terrain = p; o.Air = p; }
    else if (['carve', 'short', 'gates', 'stop', 'slip', 'leaf'].includes(m.kind) && t.disc !== 'mogul') o.Edges = p;
    else if (['powder', 'bumps', 'skin'].includes(m.kind) || t.disc === 'mogul') o.Terrain = p;
    else { o.Balance = p; if (m.spin) o.Spin = p; }
    if (t.level <= 3 && t.disc === 'base') o.Balance = p; return o; };
  // status: 0 not yet, 1 learning, 2 landed. Learning counts a quarter.
  const attributes = (sport, status) => { const got = {}, max = {}; ATTR.forEach(a => got[a] = max[a] = 0);
    all.filter(t => t.sport === sport).forEach(t => Object.entries(builds(t)).forEach(([a, p]) => { if (!t.more) max[a] += p; got[a] += p * [0, .25, 1][status[t.id] || 0]; }));
    return ATTR.map(a => [a, max[a] ? Math.round(Math.min(1, got[a] / max[a]) * 100) : 0]); };
  const core = (t, disc) => disc === 'all' || t.disc === disc || t.disc === 'base';
  // your level is the highest one where you've landed at least half of it and of every level below
  const levelOf = (sport, disc, status) => { let lv = 0;
    for (let l = 1; l <= 5; l++) { const ts = all.filter(t => t.sport === sport && t.level === l && core(t, disc)); const set = ts.filter(t => !t.more); if (!set.length) continue; if (ts.filter(t => status[t.id] === 2).length * 2 < set.length) break; lv = l; } return lv; };
  const next = (sport, disc, status, n = 3) => all.filter(t => t.sport === sport && core(t, disc) && status[t.id] !== 2 && t.needs.every(k => status[k] === 2))
    .sort((a, b) => (status[b.id] || 0) - (status[a.id] || 0) || a.level - b.level || (b.disc === disc) - (a.disc === disc)).slice(0, n);
  const path = (id, s = new Set()) => { byId[id].needs.forEach(k => path(k, s)); s.add(id); return [...s]; };
  return { DISC, LEVELS, ATTR, all, byId, builds, attributes, levelOf, next, path };
})();
if (typeof module !== 'undefined') module.exports = TRICKS;

