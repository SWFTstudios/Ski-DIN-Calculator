/* The camera angle library: the ways real ski and snowboard clips are filmed, as settings anyone can pick. Plain data, no 3D in here;
   crew.js works out where each one stands or rides on your run. The numbers come from studying how clips are shot, nothing in them was copied.
   Metres everywhere. `high` is the lens above the snow. A picture is framed in one of two ways:
     lens   a fixed piece of glass, given as the angle it sees from top to bottom (24 mm is 53, 28 mm 46, 50 mm 27, 85 mm 16)
     fill   a zoom, set so you fill this share of the height of the picture
   Then the camera either stands or rides:
     stand  `u` where along a trick (0 the lip, 1 the landing), then `down` the hill from there and `out` to the side of whatever you hit.
            `lead` is how long before the lip it cuts there, short where the jump itself would hide you.
            Between tricks there is a new place every `every` seconds: `at` says how far through that stretch, 0 is where it starts.
     ride   round you: degrees (0 behind, 90 beside, 180 ahead looking back), metres away, height. `trick` moves it during one, each line
            being [how far through the trick, seconds after that, degrees, metres, height].
   `tilt` leans the horizon, in degrees. `lamps` stands on the dark side, so the floodlights are behind you and you are a black shape.
   `slack` is how far you may wander from the middle before the camera turns after you: 0 follows exactly, 1 hardly moves. */
const ANGLES=(()=>{
  const GROUPS={jump:'Jumps',rail:'Rails',steep:'Steep and deep',foot:'On foot',first:'First person',night:'Night park'};
  const LIST={
    runin:{group:'jump',name:'Long lens',about:'A tripod far off to the side, zoomed right in. It turns with you and never shakes.',fill:.3,stand:{u:.15,down:-4,out:28,high:2.2,every:6,at:.6},slack:.12},
    chase:{group:'jump',name:'Into the jump',about:'Right on your tails, and off the jump after you.',lens:62,shake:.8,fly:true,ride:[14,3,1.1],trick:[[0,-.2,12,3,1],[.5,0,26,3.2,1.1],[1,.2,14,3.2,1.1]]},
    behind:{group:'jump',name:'Tilt up from behind',about:'Stays on the snow behind you and looks up as you pop.',lens:44,shake:.7,ride:[8,6,1.5],trick:[[0,0,8,5.6,1.4],[.6,0,14,7,1.3],[1,.6,12,6,1.5]]},
    lip:{group:'jump',name:'Square to the lip',about:'Straight out to the side of the jump, so the whole arc shows.',fill:.3,stand:{u:.35,down:0,out:13,high:1.5,every:5,at:.6},slack:.3},
    landing:{group:'jump',name:'Low at the landing',about:'Down on the snow by the landing, looking up at you.',lens:58,shake:.35,stand:{lead:.05,u:.96,down:4,out:2,high:.5,every:4,at:.9},slack:.45},

    palm:{group:'jump',name:'Glove to lens',about:'Right in front of you and under you, very wide. You reach for the lens until the glove fills the corner.',lens:84,shake:.6,fly:true,reach:true,ride:[150,2.7,.8],trick:[[0,-.15,150,2.3,.6],[.25,0,142,1.1,.75],[.7,0,128,1.1,.75],[1,.15,140,2.4,.7]]},

    beside:{group:'rail',name:'Beside the rail',about:'Rides along next to you, comes closer for the trick and drops behind as you land.',lens:50,shake:.5,ride:[62,3.4,1.1],trick:[[0,-.5,72,3.3,1],[0,.1,88,2.8,.9],[.7,0,100,2.8,.9],[1,.5,48,3.4,1.1]]},
    down:{group:'rail',name:'Down the rail',about:'Stands behind the start and looks along it as you slide away.',lens:38,shake:.25,stand:{lead:.9,u:0,down:.8,out:.9,high:1.35,every:4,at:0},slack:.35},
    exit:{group:'rail',name:'Low at the end',about:'At knee height by the end of the rail, looking up.',lens:52,shake:.35,stand:{lead:.8,u:1,down:1.6,out:1.8,high:.42,every:4,at:.9},slack:.35},
    whole:{group:'rail',name:'The whole feature',about:'Far enough back to see all of it, and only turning.',fill:.2,shake:.15,stand:{u:.5,down:2,out:14,high:1.6,every:6,at:.5},slack:.5},
    trail:{group:'rail',name:'Follow and swing out',about:'Starts behind you, drifts out as you pop on, and ends beside you.',lens:52,shake:.7,ride:[10,4.2,1.55],trick:[[0,-.3,12,4.2,1.5],[.5,0,46,3.6,1.3],[1,.2,82,3.3,1.2],[1,2,14,4.2,1.55]]},
    boots:{group:'rail',name:'Boots only',about:'Knee high and close: just your feet and what they do.',lens:42,aim:-.72,shake:.4,ride:[78,1.9,.55],trick:[[0,0,86,1.8,.55],[1,0,86,1.8,.55]]},

    slope:{group:'steep',name:'Side of the slope',about:'Waits beside and a little below, lets you ride through, then moves for the next turns.',fill:.36,shake:.4,stand:{lead:.4,u:.6,down:5,out:8,high:1,every:3.2,at:.6},slack:.6},
    valley:{group:'steep',name:'Across the valley',about:'So far away you are small on a big mountain. A slow, smooth turn.',fill:.15,stand:{lead:.3,u:.6,down:42,out:22,high:3,every:9,at:.7,far:true},slack:.3},
    cliff:{group:'steep',name:'Below the cliff',about:'Down the hill looking up, and swinging after you as you come.',fill:.27,shake:.8,stand:{lead:.1,u:1,down:17,out:4,high:1.1,every:5,at:.7,far:true},slack:.2},
    snow:{group:'steep',name:'On the snow',about:'A camera left on the snow. You come all the way down to it.',lens:50,stand:{lead:.1,u:1,down:9,out:.8,high:.38,every:4,at:.95},slack:.55},
    drop:{group:'steep',name:'At the edge',about:'Sits at the edge, very wide, as you go past and drop.',lens:72,stand:{lead:.7,u:0,down:.4,out:.6,high:.8,every:3.5,at:.6},slack:.6},
    pole:{group:'steep',name:'Camera on a pole',about:'A friend rides next to you with the camera out on a pole.',lens:78,shake:.25,ride:[98,2.3,1.35],trick:[[0,0,96,2.4,1.2],[1,0,112,2.5,1.2]]},

    square:{group:'foot',name:'Square from the side',about:'Straight from the side, still, with a longer lens.',fill:.52,stand:{u:.5,down:0,out:7,high:1.15,every:4,at:.5},slack:.35},
    low:{group:'foot',name:'Low from the side',about:'Near the ground looking up, so everything looks bigger.',lens:50,stand:{u:.5,down:1,out:3.6,high:.5,every:3.5,at:.55},slack:.45},
    front:{group:'foot',name:'In front of you',about:'Walks backwards ahead of you, a little to one side.',lens:42,shake:.6,ride:[148,4.4,1.25]},
    steps:{group:'foot',name:'Behind on the steps',about:'Down at step height, close behind you.',lens:46,shake:.5,ride:[12,2.5,.6]},
    face:{group:'foot',name:'Close on the face',about:'An arm’s length from the goggles, for the moments between runs.',lens:36,aim:.66,shake:.35,ride:[156,1.45,1.6]},
    head:{group:'foot',name:'Head on',about:'Low and far in front with a long lens, as you come at it.',fill:.46,stand:{u:1,down:15,out:.6,high:.7,every:5,at:1,far:true},slack:.2},
    above:{group:'foot',name:'From above',about:'Up on something, looking down and turning as you pass.',lens:40,shake:.7,stand:{u:.5,down:2.5,out:2.8,high:4.4,every:4,at:.55},slack:.3},
    street:{group:'foot',name:'Street follow',about:'Runs behind you. The picture bobs with every step.',lens:62,shake:1,bob:1,ride:[26,3.1,1.5],trick:[[0,0,34,3.1,1.4],[1,0,48,3.2,1.3]]},
    left:{group:'foot',name:'Left on the ground',about:'Put down behind you and left running while you go.',lens:66,stand:{u:0,down:-1,out:1,high:.32,every:4,at:.12},slack:.5},

    helmet:{group:'first',name:'Helmet, level',about:'On your helmet, wide, with the horizon held level.',shot:{camera:'hero13',lens:'super',mount:'helmet',tilt:-6,stable:'lock'}},
    trees:{group:'first',name:'Looking at your tips',about:'On your helmet and tipped down, for trees, chutes and rails.',shot:{camera:'hero13',lens:'super',mount:'helmet',tilt:-24,stable:'off'}},
    chest:{group:'first',name:'Hands and skis',about:'On your chest, with your hands and skis in the picture.',shot:{camera:'hero13',lens:'wide',mount:'chest',tilt:0,stable:'on'}},

    against:{group:'night',name:'Against the lamps',about:'Low on the dark side of the run, looking up into the floodlights. You are a black shape.',fill:.44,shake:.3,lamps:true,tilt:6,stand:{lead:.7,u:.5,down:2,out:4.6,high:.4,every:3,at:.55},slack:.5},
    burst:{group:'night',name:'Right at the lens',about:'On the snow at your line, very wide. You come so close that the spray hits the glass.',lens:84,shake:.5,lamps:true,tilt:9,stand:{lead:.5,u:1,down:4.5,out:.5,high:.3,every:2.2,at:.85,slash:3},slack:.45},
    glued:{group:'night',name:'Glued to you',about:'An arm’s length behind your shoulder, tilted, and off every jump with you.',lens:82,shake:.9,fly:true,lamps:true,tilt:11,ride:[34,2.1,.85],trick:[[0,-.2,40,2.1,.7],[.5,0,62,2.2,.6],[1,.2,40,2.1,.8]]},
    steel:{group:'night',name:'Lens on the steel',about:'Beside the tube at its own height, so close it fills the corner of the picture.',lens:76,shake:.55,lamps:true,tilt:-10,ride:[64,2.2,.6],trick:[[0,-.3,80,2,.5],[.7,0,104,1.9,.5],[1,.2,118,2.1,.5]]},
    ahead:{group:'night',name:'Just ahead of you',about:'Rides in front looking back, low and wide, with your lamp in the lens.',lens:74,shake:.8,lamps:true,tilt:7,ride:[152,2.5,.7]}
  };
  const LIMITS={near:[.6,2],high:[.4,2.5]}, SIDES={auto:'Best side',left:'Your left',right:'Your right'};
  const num=(v,[a,b])=>Number.isFinite(+v)&&v!=null?Math.max(a,Math.min(b,+v)):1;
  const tidy=a=>{const id=Object.hasOwn(LIST,a?.id||'')&&!LIST[a.id].shot?a.id:'runin';return {id,side:Object.hasOwn(SIDES,a?.side||'')?a.side:'auto',near:num(a?.near,LIMITS.near),high:num(a?.high,LIMITS.high)};};
  return {GROUPS,LIST,LIMITS,SIDES,tidy,
    of:g=>Object.entries(LIST).filter(([,a])=>a.group===g),
    // How much this one shakes by itself: a tripod not at all.
    shake:a=>LIST[tidy(a).id].shake||0,
    // The angle to film a trick from, in one of the ready-made edits. `i` makes the next trick look different.
    pick:(style,t,i=0)=>{const l={park:t.rail?['beside','exit','trail','whole']:['runin','chase','landing','behind'],steep:['cliff','slope','drop'],street:t.rail?['exit','down','whole']:['low','square','lip']}[style];return l[i%l.length];}
  };
})();
globalThis.ANGLES=ANGLES;
if(typeof module!=='undefined')module.exports=ANGLES;
