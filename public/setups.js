/* Control setups. Every key, button and stick is matched to an action by name, so a layout is only a list of who does what.
   Keyboard inputs are key codes. Controller inputs are short strings: `b0` is a button, `a1+` and `a1-` the two ways along an axis that
   springs back to the middle, and `a2+r` an axis that rests at its other end, like a throttle. No DOM in here. */
const SETUPS=(()=>{
  // action: [what it does, the key makeKeys knows it by]. Actions without a key are shortcuts, and fire once per press.
  const DO={
    push:['Push off, tuck, front flip','KeyW'],brake:['Slow down, backflip','KeyS'],left:['Carve and spin left','KeyA'],right:['Carve and spin right','KeyD'],
    pop:['Pop: hold to crouch, let go to jump','Space'],gUp:['Grab the nose','ArrowUp'],gDown:['Grab the tail','ArrowDown'],gLeft:['Grab on the left','ArrowLeft'],gRight:['Grab on the right','ArrowRight'],
    tweak:['Bigger grab, softer edges, run','ShiftLeft'],rodeoL:['Rodeo left','KeyQ'],rodeoR:['Rodeo right','KeyE'],nose:['Nose press','KeyZ'],tail:['Tail press','KeyX'],
    camera:['Next camera'],eye:['First person'],near:['Near camera'],mid:['Middle camera'],far:['Far camera'],action:['Action cam'],lens:['Action cam settings'],
    boots:['Buckle or loosen boots'],bindings:['Step out of your kit, or back in'],hand:['Camera pole to your other hand'],record:['Record on or off'],sound:['Sound on or off'],restart:['Back to the top'],pause:['Pause'],help:['Show all controls']
  };
  const GROUPS=[['Steer and spin',['push','brake','left','right','rodeoL','rodeoR']],['Pop and grab',['pop','gUp','gDown','gLeft','gRight','tweak','nose','tail']],['Shortcuts',['camera','pause','restart','record','boots','bindings','hand','sound','help']],['Pick a camera',['eye','near','mid','far','action','lens']]];
  const PAIR={left:'right',push:'brake',gLeft:'gRight',gUp:'gDown'};for(const [a,b] of Object.entries(PAIR))PAIR[b]=a;

  /* keyboard */
  const CAMS={eye:['Digit1'],near:['Digit2'],mid:['Digit3'],far:['Digit4'],action:['Digit5'],lens:['KeyV'],camera:['KeyC']};
  const ARROWS={gUp:['ArrowUp'],gDown:['ArrowDown'],gLeft:['ArrowLeft'],gRight:['ArrowRight']};
  const WASD={push:['KeyW'],left:['KeyA'],brake:['KeyS'],right:['KeyD'],rodeoL:['KeyQ'],rodeoR:['KeyE'],nose:['KeyZ'],tail:['KeyX'],pop:['Space'],tweak:['ShiftLeft','ShiftRight']};
  const REST={boots:['KeyB'],bindings:['KeyF'],restart:['KeyR'],record:['KeyL'],hand:['KeyT'],sound:['KeyM'],pause:['KeyP'],help:['KeyH','Slash']};
  // `one` is one-handed play: hold pop in the air and the steering keys, or the stick, pick the grab while your spin carries on.
  const KEYLAYOUTS={
    standard:{name:'Standard',about:'WASD steers with your left hand, the arrows grab with your right.',map:{...WASD,...ARROWS,...CAMS,...REST}},
    home:{name:'Home row',about:'For two hands, with straight wrists. Rest your pointing fingers on the bumps of F and J: E, S, D and F steer, I, J, K and L grab, and either thumb pops with Space. A makes a grab bigger, so you don’t need Shift.',map:{...CAMS,push:['KeyE'],left:['KeyS'],brake:['KeyD'],right:['KeyF'],rodeoL:['KeyW'],rodeoR:['KeyR'],gUp:['KeyI','ArrowUp'],gLeft:['KeyJ','ArrowLeft'],gDown:['KeyK','ArrowDown'],gRight:['KeyL','ArrowRight'],pop:['Space'],tweak:['KeyA','ShiftLeft','ShiftRight'],nose:['KeyX'],tail:['KeyC'],camera:['KeyT'],boots:['KeyB'],bindings:['KeyG'],restart:['Backspace'],record:['Quote'],hand:['KeyY'],sound:['KeyM'],pause:['KeyP'],help:['KeyH','Slash']}},
    lefty:{name:'Left-handed',about:'The other way round: the arrows steer with your right hand, WASD grabs with your left.',map:{...CAMS,...REST,push:['ArrowUp'],brake:['ArrowDown'],left:['ArrowLeft'],right:['ArrowRight'],gUp:['KeyW'],gLeft:['KeyA'],gDown:['KeyS'],gRight:['KeyD'],rodeoL:['Comma'],rodeoR:['Period'],nose:['KeyZ'],tail:['KeyX'],pop:['Space'],tweak:['ShiftLeft','ShiftRight']}},
    left:{name:'Left hand only',one:true,about:'Everything around WASD and Space. In the air, hold Space and push W, A, S or D to grab. Your spin carries on.',map:{...WASD,...ARROWS,...CAMS,...REST,record:['KeyG'],hand:['Backquote'],sound:['KeyT'],pause:['Tab'],help:['KeyH']}},
    right:{name:'Right hand only',one:true,about:'IJKL or the arrows steer, Space or Enter pops. In the air, hold pop and push a direction to grab. Your spin carries on.',map:{...CAMS,push:['KeyI','ArrowUp'],left:['KeyJ','ArrowLeft'],brake:['KeyK','ArrowDown'],right:['KeyL','ArrowRight'],rodeoL:['KeyU'],rodeoR:['KeyO'],nose:['Comma'],tail:['Period'],pop:['Space','Enter'],tweak:['ShiftRight','Semicolon'],camera:['KeyY'],boots:['BracketLeft'],bindings:['BracketRight'],restart:['Backspace'],record:['Backslash'],hand:['Quote'],sound:['KeyM'],pause:['KeyP'],help:['KeyH','Slash']}}
  };
  const KEYNAMES={Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Shift',ShiftRight:'Right Shift',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',Backspace:'Delete',CapsLock:'Caps Lock'};
  // The part of a keyboard you play on, row by row, for the picture on the Keyboard page.
  const BOARD=[['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP'],['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon'],['ShiftLeft','KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','ArrowUp'],['Space','ArrowLeft','ArrowDown','ArrowRight']];
  const JOBS={push:'steer',brake:'steer',left:'steer',right:'steer',gUp:'grab',gDown:'grab',gLeft:'grab',gRight:'grab',pop:'pop',tweak:'more',rodeoL:'more',rodeoR:'more'};
  /* How far a stick has to go for how much turn. `half`: what half a push gives you, see thumbAxes in keys.js. */
  const STEERING={soft:'Precise: half a push gives about a quarter of a turn. Best for lining up a rail or holding a straight line.',normal:'Balanced: half a push gives a little over a third of a turn. A good start for everyone.',quick:'Quick: half a push already gives more than half a turn. Best for fast carves, but it wanders more easily.'};
  const TURNING={soft:'Smooth: a turn builds up over about half a second. A tap nudges you, holding the key carves.',normal:'Balanced: a turn builds up over about a third of a second.',quick:'Quick: you turn hard almost at once, even from a short tap.'};
  const keyLabel=c=>KEYNAMES[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Pad ');
  // Escape always pauses. The browser and the computer want the rest for themselves.
  const canUse=c=>!!c&&!/^(Escape|Control|Alt|Meta|OS|Fn|F\d)/.test(c);

  /* controllers. Button numbers are the web's standard ones: 0 to 3 the face buttons (bottom, right, left, top);
     4 5 shoulders, 6 7 triggers, 8 9 the small middle ones, 10 11 stick clicks, 12 to 15 the d-pad. */
  const stick=(n,x,y)=>({[x[0]]:[`a${n}-`],[x[1]]:[`a${n}+`],[y[0]]:[`a${n+1}-`],[y[1]]:[`a${n+1}+`]});
  const BODY=[['left','right'],['push','brake']], HAND=[['gLeft','gRight'],['gUp','gDown']];
  const DPAD={nose:['b12'],tail:['b13'],record:['b14'],sound:['b15']}, MIDDLE={restart:['b8'],pause:['b9']};
  const PADLAYOUTS={
    standard:{name:'Default',about:'Left stick steers, right stick grabs, right trigger pops.',map:{...stick(0,...BODY),...stick(2,...HAND),...DPAD,...MIDDLE,pop:['b7','b0'],tweak:['b6'],rodeoL:['b4'],rodeoR:['b5'],camera:['b1'],boots:['b2'],bindings:['b3'],action:['b11']}},
    southpaw:{name:'Southpaw',about:'The other way round: right stick steers, left stick grabs, left trigger pops.',map:{...stick(2,...BODY),...stick(0,...HAND),...DPAD,...MIDDLE,pop:['b6','b0'],tweak:['b7'],rodeoL:['b4'],rodeoR:['b5'],camera:['b1'],boots:['b2'],bindings:['b3'],action:['b10']}},
    buttons:{name:'Button grabs',about:'Left stick steers and the four face buttons grab. Right trigger pops.',map:{...stick(0,...BODY),...MIDDLE,gUp:['b3'],gDown:['b0'],gLeft:['b2'],gRight:['b1'],pop:['b7'],tweak:['b6'],rodeoL:['b4'],rodeoR:['b5'],camera:['b12'],record:['b13'],boots:['b14'],bindings:['b15'],action:['b11']}},
    left:{name:'Left hand only',one:true,about:'Left stick steers, left trigger pops. In the air, hold the trigger and push the stick to grab. Your spin carries on.',map:{...stick(0,...BODY),pop:['b6'],tweak:['b4'],camera:['b12'],restart:['b13'],boots:['b14'],bindings:['b15'],pause:['b10','b8']}},
    right:{name:'Right hand only',one:true,about:'Right stick steers, right trigger pops. In the air, hold the trigger and push the stick to grab. Your spin carries on.',map:{...stick(2,...BODY),pop:['b7'],tweak:['b5'],camera:['b3'],restart:['b1'],boots:['b2'],bindings:['b0'],pause:['b9','b11']}}
  };
  // A drone radio sends channels, not sticks. Forward on the pitch stick is plus, the opposite of a game controller.
  const radio=(roll,pitch,throttle,yaw)=>({right:[`a${roll}+`],left:[`a${roll}-`],push:[`a${pitch}+`],brake:[`a${pitch}-`],gRight:[`a${yaw}+`],gLeft:[`a${yaw}-`],gUp:[`a${throttle}+r`],pop:[`a${throttle}+r`]});
  const FLY='Roll and pitch steer. Raise the throttle to crouch and drop it to pop. In the air, yaw and throttle grab.';
  const RADIOLAYOUTS={
    aetr:{name:'Default (AETR)',about:FLY+' For radios in the usual AETR channel order.',sticks:['Roll','Pitch','Throttle','Yaw'],map:radio(0,1,2,3)},
    taer:{name:'TAER',about:FLY+' For radios set to throttle first.',sticks:['Throttle','Roll','Pitch','Yaw'],map:radio(1,2,0,3)}
  };
  const DIRS=["↑","↓","←","→"].map(d=>"D-pad "+d);
  const FAMILY={
    xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','Left stick click','Right stick click',...DIRS,'Xbox button'],
    ps:['✕','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3',...DIRS,'PS button','Touchpad'],
    nintendo:['B','A','Y','X','L','R','ZL','ZR','−','+','Left stick click','Right stick click',...DIRS,'Home']
  };
  // Where a PlayStation controller puts things when the browser hands it over untranslated.
  const RAW={ps3:{b:[14,13,15,12,10,11,8,9,0,3,1,2,4,6,7,5,16],a:[0,1,2,5]},ps4:{b:[1,2,0,3,4,5,6,7,8,9,10,11,,,,,12,13],a:[0,1,2,5]}};
  const PS={'0268':'PS3 controller','05c4':'PS4 controller','09cc':'PS4 controller','0ba0':'PS4 controller','0ce6':'PS5 controller','0df2':'PS5 Edge controller'};
  // What is this thing? Browsers write the id in three different ways.
  function identify(pad){
    const id=pad.id||'', m=id.match(/Vendor:\s*([0-9a-f]{4}).*Product:\s*([0-9a-f]{4})/i)||id.match(/^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i);
    const v=m?.[1].toLowerCase().padStart(4,'0'), p=m?.[2].toLowerCase().padStart(4,'0'), standard=pad.mapping==='standard';
    const plain=id.replace(/\s*\([^)]*(Vendor|STANDARD)[^)]*\)?/i,'').replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i,'').trim();
    const kind=v==='1209'&&p==='4f54'||/edgetx|opentx|radiomaster|taranis|frsky|jumper/i.test(id)?'radio':v==='054c'||/dualshock|dualsense|playstation|sony/i.test(id)?'ps':v==='057e'||/nintendo|joy-con|pro controller/i.test(id)?'nintendo':v==='045e'||/xbox|xinput/i.test(id)||standard?'xbox':'other';
    const raw=!standard&&kind==='ps'?p==='0268'||/ps\(r\)3|playstation.?3|dualshock ?3/i.test(id)?'ps3':'ps4':'';
    return {key:m?v+':'+p:plain.toLowerCase().slice(0,60)||'controller',name:kind==='ps'&&PS[p]||plain.replace(/^(EdgeTX|OpenTX)\s+/i,'').replace(/\s+Joystick$/i,'')||(kind==='radio'?'Drone radio':'Controller'),kind,raw,
      sure:standard||!!raw||kind==='radio'};
  }
  const layoutsFor=who=>who.kind==='radio'?RADIOLAYOUTS:PADLAYOUTS;
  const translate=(input,raw)=>{if(!raw)return input;const n=RAW[raw][input[0]][+input.match(/\d+/)[0]];return n===undefined?null:input.replace(/\d+/,n);};
  function untranslate(input,raw){if(!raw)return input;const n=RAW[raw][input[0]].indexOf(+input.match(/\d+/)[0]);return n<0?null:input.replace(/\d+/,n);}
  function padLabel(input,who,layout){
    const n=+input.match(/\d+/)[0], way=/\+/.test(input), at=untranslate(input,who.raw);
    if(who.kind==='radio'){
      if(input[0]==='b')return 'CH'+(n+9);
      const s=layoutsFor(who)[layout]?.sticks[n];return (s||'CH'+(n+1))+(input.endsWith('r')?'':s==='Pitch'||s==='Throttle'?way?' ↑':' ↓':way?' →':' ←');
    }
    if(at&&who.kind!=='other'){
      if(at[0]==='b')return FAMILY[who.kind][+at.slice(1)]||'Button '+(n+1);
      const a=+at.match(/\d+/)[0];if(a<4)return (a<2?'Left stick ':'Right stick ')+(a%2?way?'↓':'↑':way?'→':'←');
    }
    return input[0]==='b'?'Button '+(n+1):'Axis '+(n+1)+(way?' +':' −');
  }

  /* one finished map out of a layout and the changes someone made to it */
  const list=v=>(Array.isArray(v)?v:[]).filter(x=>typeof x==='string');
  function settle(base,changes){const out={};for(const a in DO)out[a]=changes&&Array.isArray(changes[a])?list(changes[a]):base[a]||[];return out;}
  function forKeys(saved){
    const id=Object.hasOwn(KEYLAYOUTS,saved?.layout||'')?saved.layout:'standard', L=KEYLAYOUTS[id], map=settle(L.map,saved?.map);
    return {id,...L,map,changed:Object.keys(saved?.map||{}).length>0,label:keyLabel};
  }
  function forPad(who,saved){
    const all=layoutsFor(who), id=Object.hasOwn(all,saved?.layout||'')?saved.layout:Object.keys(all)[0], L=all[id];
    const base=Object.fromEntries(Object.entries(L.map).map(([a,v])=>[a,v.map(i=>translate(i,who.raw)).filter(Boolean)]));
    return {id,...L,map:settle(base,saved?.map),dead:+saved?.dead||0,changed:Object.keys(saved?.map||{}).length>0,label:i=>padLabel(i,who,id)};
  }
  /* Give an action a new input. Whatever had it gets the old one in exchange, so nothing is left without a button by surprise.
     Half a stick brings the other half along. Returns only what changed. */
  function assign(map,action,input){
    const next={...map}, out={};
    const give=(a,i)=>{const old=next[a];if(old.length===1&&old[0]===i)return;for(const o in next)if(o!==a&&next[o].includes(i)){const left=next[o].filter(x=>x!==i);next[o]=out[o]=left.length?left:old.filter(x=>x!==i);}next[a]=out[a]=[i];};
    give(action,input);
    if(/^a\d+[+-]$/.test(input)&&PAIR[action])give(PAIR[action],input.slice(0,-1)+(input.endsWith('+')?'-':'+'));
    return out;
  }
  // The words for a setup, used by the hint bar and the full list.
  function names(setup){
    const {map,label,one}=setup, n={one:!!one}, first=a=>map[a]?.[0], bare=i=>label(i).replace(/ [←→↑↓+−]$/,'');
    for(const a in DO)n[a]=first(a)?label(first(a)):'';
    n.pair=(a,b,sep=' / ')=>{const x=first(a), y=first(b);if(!x||!y)return n[a]||n[b];return /^a\d+[+-]$/.test(x)&&/^a\d+[+-]$/.test(y)&&parseInt(x.slice(1))===parseInt(y.slice(1))?bare(x)+(/[↑↓]$/.test(n[a])?' ↕\uFE0E':' ↔\uFE0E'):n[a]+sep+n[b];};
    n.four=(u,l,d,r)=>{const all=[u,l,d,r].filter(first);if(all.every(a=>/^Arrow/.test(first(a))))return '← ↑ ↓ →';if(all.every(a=>/^a/.test(first(a))))return [...new Set(all.map(a=>bare(first(a))))].join(', ');return all.map(a=>n[a]).join(' ');};
    n.body=n.four('push','left','brake','right');n.grab=one?n.pop+' + '+n.body:n.four('gUp','gLeft','gDown','gRight');
    n.keys=setup.label===keyLabel;
    return n;
  }
  return {BOARD,JOBS,STEERING,TURNING,DO,GROUPS,PAIR,KEYLAYOUTS,PADLAYOUTS,RADIOLAYOUTS,canUse,keyLabel,identify,layoutsFor,padLabel,translate,forKeys,forPad,assign,names};
})();

/* How far one input is pushed, 0 to 1. Until a controller sends its first report every axis says exactly 0, which for a throttle would be half way up. */
function padValue(pad,input){
  const n=parseInt(input.slice(1));
  if(input[0]==='b'){const b=pad.buttons[n];return !b?0:Math.max(b.value||0,b.pressed&&!b.value?1:0);}
  const v=pad.axes[n], d=input.includes('+')?1:-1;
  if(!Number.isFinite(v)||v===0)return 0;
  return Math.max(0,Math.min(1,input.endsWith('r')?(v*d+1)/2:v*d));
}
/* Reads a controller through its setup, once a frame. `shape` bends the steering stick the way the touch pad does. */
function makePadReader(shape){
  const DIR=new Set(['push','brake','left','right','gUp','gDown','gLeft','gRight']);
  let on=new Set(), quiet=new Set(), sector=null, ready=false, seen=new Map();
  return {
    // Whatever is held now does nothing until it has been let go. The button that closed a menu must not also pop.
    hush(){quiet=new Set(on);sector=null;},
    forget(){on.clear();quiet.clear();seen.clear();sector=null;ready=false;},
    // Has this one been touched since last time? A stick that only drifts has not.
    moved(pad){
      const now=[...pad.axes,...pad.buttons.map(b=>b.value||+b.pressed)], was=seen.get(pad.index);
      if(!was||was.length!==now.length){seen.set(pad.index,now);return now.slice(pad.axes.length).some(v=>v>.5);}
      if(!now.some((v,i)=>Math.abs(v-was[i])>.25))return false;
      seen.set(pad.index,now);return true;
    },
    read(pad,setup,p={},curve='normal'){
      const {map,dead}=setup, get=a=>map[a].reduce((m,i)=>Math.max(m,padValue(pad,i)),0), air=p.surface==='air';
      const near=(x,y)=>{const l=Math.hypot(x,y);if(l<=dead)return [0,0];const k=dead?(l-dead)/(1-dead)/l:1;return [x*k,y*k];};
      const [bx,by]=near(get('right')-get('left'),get('push')-get('brake')), body=shape(bx,-by,1,curve);
      /* A throttle that both pops and grabs: on the snow it only pops. In the air it has to come down first, then it is the hand. */
      const shared=map.pop.find(i=>map.gUp.includes(i)||map.gDown.includes(i)), up=shared?padValue(pad,shared):0;
      if(!air)ready=false;else if(up<.3)ready=true;
      const level=a=>map[a].reduce((m,i)=>Math.max(m,i===shared&&!ready?0:padValue(pad,i)),0);
      const [hx,hy]=near(level('gRight')-level('gLeft'),level('gUp')-level('gDown')), push=Math.hypot(hx,hy);
      if(push<(sector===null?.5:.35))sector=null;
      else{const s=Math.atan2(hx,hy)/(Math.PI/4), off=sector===null?9:Math.abs(((s-sector)%8+12)%8-4);if(off>.65)sector=(Math.round(s)+8)%8;}
      const now=new Set(), pressed=[];
      for(const a in map)if(!DIR.has(a)){
        const v=a==='pop'&&shared&&air&&ready?map.pop.reduce((m,i)=>i===shared?m:Math.max(m,padValue(pad,i)),0):get(a);
        if(v>=(on.has(a)?.35:.5)){now.add(a);if(!on.has(a))pressed.push(a);}
      }
      for(const a of quiet)if(!now.has(a))quiet.delete(a);
      on=now;
      const grab=sector===null?[]:[...sector===7||sector<2?['gUp']:[],...sector>2&&sector<6?['gDown']:[],...sector>0&&sector<4?['gRight']:[],...sector>4?['gLeft']:[]];
      return {body,hand:[hx,hy],grab,down:[...now].filter(a=>!quiet.has(a)),pressed};
    }
  };
}
/* Holds down the keys that a controller's buttons stand for, on a makeKeys of its own. */
function makePadPlay(keys){
  const PLAY=Object.keys(SETUPS.DO).filter(a=>SETUPS.DO[a][1]), ARROW=['gUp','gDown','gLeft','gRight'];let was=[];
  return {
    forget(){was=[];},
    step(setup,read){
      keys.oneHand(setup.one);keys.tilt(...read.body);
      const want=new Set([...read.down,...read.grab]), held=was.length>0;
      if(!setup.one||read.grab.length)for(const a of PLAY){
        if(['push','brake','left','right'].includes(a))continue;
        const code=SETUPS.DO[a][1], dir=ARROW.includes(a);
        if(want.has(a)&&!keys.held(code)){if(dir&&held)keys.swing(code);else keys.press(code);}else if(!want.has(a)&&keys.held(code))keys.lift(code);
      }else for(const a of ['pop','tweak','rodeoL','rodeoR','nose','tail']){const code=SETUPS.DO[a][1];if(want.has(a))keys.press(code);else if(keys.held(code))keys.lift(code);}
      was=read.grab;
    }
  };
}
/* Waits for someone to push one thing. `poll` gives its name once, then `free` says when it has been let go. */
function makePadLearner(pad){
  const base={a:[...pad.axes],b:pad.buttons.map(b=>b.pressed||b.value>.5)};
  let same='', times=0, got=null;
  return {
    poll(pad){
      if(got)return null;
      let best='', most=.55;
      pad.buttons.forEach((b,i)=>{const v=Math.max(b.value||0,+b.pressed);if(!base.b[i]&&v>.55&&most<2){best='b'+i;most=2;}});
      pad.axes.forEach((v,i)=>{const d=v-base.a[i];if(Math.abs(d)>most){most=Math.abs(d);best='a'+i+(d>0?'+':'-')+(Math.abs(base.a[i])>.7?'r':'');}});
      times=best&&best===same?times+1:0;same=best;
      return times>=3?got=best:null;
    },
    free(pad){if(!got)return false;const n=parseInt(got.slice(1));return got[0]==='b'?!pad.buttons[n]?.pressed:Math.abs(pad.axes[n]-base.a[n])<.4;}
  };
}
if(typeof module!=='undefined')module.exports={SETUPS,padValue,makePadReader,makePadPlay,makePadLearner};
