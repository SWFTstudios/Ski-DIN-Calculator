/* The trick runs: one ride down a line of jumps, small to XL, or a line of rails, and a different trick to try at each one. No DOM in here.
   onboard.js puts it on screen, the two hills are JUMPRUN and JIBRUN in course.js, and howto.js says what to press and whether it counted.
   A miss never stops you: the next jump is already coming. */
const TRICKRUN=(()=>{
  const HOW=typeof HOWTO==='undefined'?require('./howto.js'):HOWTO;
  const SIZES={S:'Small',M:'Medium',L:'Large',XL:'XL'}, JIBS=['Wide box','Narrow box','Rail','Tube','Long rail','Down-flat-down','Rainbow box'];
  /* What can be asked at each jump, by size, or at each rail in turn. Every entry can be landed there: test/trickrun.test.mjs rides them all.
     'a>b' is one grab and then another in the same air, and '*' is whatever you like. */
  const SETS=[
    {id:'grabs',name:'Grabs',run:'jumprun',about:'A new grab on every jump.',
      ski:{S:['safety','mute','japan','tailgrab','eagle'],M:['blunt','stale','nosegrab','daffy'],L:['cuban','critical','liukang','octo'],XL:['truck','seaman','genie','dubtail','dubblunt']},
      board:{S:['b-indy','b-melon','b-nose','b-tailgrab'],M:['b-method','b-stale','b-indy','b-melon'],L:['b-crail','b-rocket','b-method'],XL:['b-method','b-crail','b-rocket','b-stale']}},
    {id:'spins',name:'Spins',run:'jumprun',about:'From a half turn up to two and a half.',
      ski:{S:['180','180-right','360','360-right'],M:['360','540','360-right','540-right'],L:['720','540','720-right','540-right'],XL:['900','720','900-right','720-right']},
      board:{S:['b-fs180','b-bs180'],M:['b-fs360','b-bs360'],L:['b-540','b-bs540','b-720','b-fs720'],XL:['b-720','b-fs720','b-bs900','b-fs900']}},
    {id:'flips',name:'Flips',run:'jumprun',about:'Backflips, rodeos, mistys and corks.',
      ski:{S:['backflip','rodeo5'],M:['misty5','flat5','rodeo5-right','cork5'],L:['cork7','bio5','cork5-right','rodeo7','misty7'],XL:['cork7','misty9','cork9','flat7','bio7']},
      board:{S:['b-backflip'],M:['b-fs-rodeo5','b-bs-rodeo5','b-fs-misty5','b-fs-flat5'],L:['b-bs-misty5','b-bs-flat5','b-fs-cork7','b-bs-cork7'],XL:['b-fs-cork7','b-bs-cork7','b-fs-cork9','b-bs-cork9']}},
    {id:'combos',name:'Combos',run:'jumprun',about:'Two grabs in one air, and grabs in a spin.',
      ski:{S:['safety>mute','japan>tailgrab','360safety'],M:['safety>blunt','nosegrab>blunt','360safety-right','mute>japan'],L:['720','cuban>blunt','cork7','stale>mute'],XL:['900','cork7','tailgrab>blunt','truck>tailgrab']},
      board:{S:['b-indy>b-tailgrab','b-melon>b-nose','b-bs360'],M:['b-bs360','b-method>b-indy','b-540'],L:['b-540','b-bs540','b-720','b-nose>b-tailgrab'],XL:['b-fs720','b-720','b-fs900','b-bs900']}},
    {id:'any',name:'Frenzy',run:'jumprun',about:'Eight jumps, any trick you want. Go for points.',
      ski:{S:['*'],M:['*'],L:['*'],XL:['*']},board:{S:['*'],M:['*'],L:['*'],XL:['*']}},
    {id:'jibs',name:'Jibs',run:'jibrun',about:'Boxes, rails and a tube, with a new slide on each.',
      ski:[['box'],['slide'],['rail-left','rail-right'],['swout','lip-left'],['swap','blind-swap','swap-right'],['270out','270out-right'],['*']],
      board:[['b-5050'],['b-board'],['b-5050','b-board'],['b-board','b-270out'],['b-270out','b-270out-bs'],['b-270out-bs','b-board'],['*']]}
  ];
  const LAST=1; // the last one of every run is yours
  // How fast time runs in the air and on a rail. The game itself is never changed: this is only for these runs, and only when you ride alone.
  const SLOW=[[1,'Off'],[1.5,'A little'],[2,'Half speed'],[3,'Slowest']], slowOf=n=>SLOW.some(([v])=>v===+n)?+n:2;
  const setOf=id=>SETS.find(s=>s.id===id)||null;
  const bare=name=>String(name||'').replace(/\bSwitch /g,'');

  /* One goal: a trick to do. `trick(id)` finds it in tricks.js. */
  function goalOf(id,trick){
    if(id==='*')return {id,name:'Any trick you want',any:true,parts:[]};
    const parts=id.split('>').map(trick);if(parts.some(t=>!t))return null;
    return {id,name:parts.length<2?parts[0].name:parts.map(t=>t.name.replace(/ grab$/i,'')).join(' to '),parts};
  }
  /* Coming in backwards, a spin has a name of its own, and a flip or a swap turns into another trick with the same thumbs. So then a run asks for the
     switch spin if there is one, or for something that doesn't turn, or else for half turns that bring you round again. */
  const ROUND={ski:{S:['sw180','sw180-right'],M:['sw540','sw180-right'],L:['sw540','sw540-right'],XL:['sw540','sw540-right']},
    board:{S:['b-switch-fs180','b-switch-bs180'],M:['b-switch-bs180','b-switch-fs540'],L:['b-switch-fs540','b-switch-bs540'],XL:['b-switch-bs540','b-switch-fs540']}}, HARD=new Set(['swcork9']);
  const turning=t=>!!(t.motion.spin||t.motion.flip||t.motion.swap||t.motion.cork);
  function backwards(ids,trick,round){
    const out=ids.map(id=>{if(id==='*'||!id.split('>').some(i=>turning(trick(i))))return id;const other=id.startsWith('b-')?'b-switch-'+id.slice(2):'sw'+id;return trick(other)&&!HARD.has(other)?other:null;}).filter(Boolean);
    return out.length?out:round;
  }
  // What to press: the rows of howto.js, and for a second grab one more.
  function stepsOf(goal,words,dial){
    if(goal.any)return [];
    const [a,b]=goal.parts, rows=HOW.steps(a,words,dial).map(r=>({...r,name:HOW.short(a,r.part)}));if(!b)return rows;
    const at=rows.findIndex(r=>r.part==='Grab'), next=HOW.steps(b,words,dial).find(r=>r.part==='Grab');
    rows.splice(at+1,0,{...next,name:'Then',text:'let go for a moment, then the next one: '+next.text});return rows;
  }
  // Did it count? `call` gives the game's own name for a trick. Riding in backwards and extra grabs are fine.
  function counted(goal,call,feat,goofy){
    if(!feat?.name)return false;if(goal.any)return true;
    return goal.parts.every(t=>{const c=call(t);return c!==null&&(HOW.landed(t,c,feat,goofy)||HOW.landed(t,c,{...feat,name:bare(feat.name)},goofy));});
  }

  /* A ride. `o`: {set, board, features, trick(id), call(trick), seen} where `seen` remembers how often each trick was landed, {id: times}, so a run asks
     for what you have done least. `tick(p)` gives back what just happened: null, {what:'goal'}, {what:'good'|'miss', ...}, or {what:'end'}. */
  function make(o){
    const list=o.features.filter(f=>/^(Jump|Jib) \d+$/.test(f.name)).sort((a,b)=>a.s-b.s), rail=o.set.run==='jibrun', asked=new Set(), out=[];
    let at=-1, goal=null, feat=null, falls=0, done=false, clear=0;
    const pool=(i,switched)=>{
      const kind=o.board?'board':'ski', all=o.set[kind];if(i>=list.length-LAST)return ['*'];
      const ids=rail?all[i]||['*']:all[list[i].size];return switched?backwards(ids,o.trick,rail?[o.board?'b-board':'rail-left']:ROUND[kind][list[i].size]):ids;
    };
    function pick(i,switched){
      const ids=pool(i,switched), fresh=ids.filter(id=>!asked.has(id)), from=fresh.length?fresh:ids, n=id=>o.seen?.[id]||0;
      const id=from.reduce((a,b)=>n(b)<n(a)?b:a);asked.add(id);
      return goalOf(id,o.trick)||goalOf('*',o.trick);
    }
    const back=p=>Math.cos(p.heading)<0;
    function go(i,p){at=i;clear=0;goal=pick(i,back(p));feat=p.feat;falls=p.stats.falls;return {what:'goal',goal,index:at};}
    function close(ok,p,why){
      const name=ok||why==='other'?String(p.feat?.name||'').replace(/Tweaked /g,''):'';
      const r={goal,index:at,ok,why,name,score:ok?p.feat?.score||0:0};out.push(r);if(ok&&o.seen&&!goal.any)o.seen[goal.id]=(o.seen[goal.id]||0)+1;
      done=true;return {what:ok?'good':'miss',...r};
    }
    return {
      list, pool, results:out, get goal(){return goal;}, get index(){return at;}, get judged(){return done;}, get feature(){return list[at];},
      size:i=>rail?JIBS[i]||'Rail':SIZES[list[i].size]||'', get landed(){return out.filter(r=>r.ok).length;}, get points(){return out.reduce((n,r)=>n+r.score,0);},
      begin(p){done=false;return go(0,p);},
      next(p){if(at+1>=list.length)return {what:'end'};done=false;return go(at+1,p);},
      // Where to be put down after a fall, to roll into the one that comes next.
      spot(i){const f=list[Math.min(i,list.length-1)];return {s:Math.max(4,f.s-(rail?30:44)),x:0,v:rail?8.5:[8.5,12,13.5,15,16,17.5,18.5,19.5][i]||9};},
      tick(p){
        if(done||at<0)return null;const f=list[at];
        if(p.stats.falls>falls)return close(false,p,'fell');falls=p.stats.falls;
        if(p.s<f.s){feat=p.feat;return null;} // a hop on the way in is not the trick
        if(p.surface!=='snow'||p.rail){clear=0;return null;}
        if(p.feat&&p.feat!==feat&&(!rail||p.s>f.s+(f.on||0)+1)){const ok=counted(goal,o.call,p.feat,p.goofy);feat=p.feat;return close(ok,p,ok?'':p.feat.name?'other':'nothing');}
        if(p.s>f.s+(rail?f.off:f.knuckle)+6&&++clear>12)return close(false,p,'nothing');
        return null;
      }
    };
  }
  return {SETS,SLOW,slowOf,setOf,goalOf,stepsOf,counted,make};
})();
if(typeof module!=='undefined')module.exports=TRICKRUN;
