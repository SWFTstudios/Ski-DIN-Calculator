/* The shovel. On an open mountain, off your skis or board, you pile up a booter of your own or pack a trail to it. No graphics in here: the snow is
   drawn by roamview.js, the shovel by shovelview.js. docs/shovel.md says how it plays.
   A piece of work is plain data, small enough to save and to send to friends:
     booter {id, k:'booter', s, x, way, n}   where its lip is, which way it throws you, and how many scoops are in it
     trail  {id, k:'trail', p:[[s,x],...]}    the line somebody packed */
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t);return t*t*(3-2*t);}, mix=(a,b,k)=>a+(b-a)*k, wrap=a=>a-2*pi*Math.round(a/(2*pi));
export const FULL=30;                 // scoops until a booter is as big as it gets
export const SCOOP=1.15;              // seconds one takes
const THROWN=.66;                     // how far through a stroke the snow lands on the pile
export const LANE=1.1, STEP=1.6, LONG=70; // a packed trail: half its width in metres, how far apart its points are, and how many it has at most
export const KEEP={booter:12,trail:6}; // how many of your own stay on one mountain. The oldest melts first
export const SPADE={spade:0,spadeK:0,spadeT:0}; // on the rider: the shovel is out, you are digging, and how many strokes you have done, and how far through this one

/* ---------- what the snow becomes ---------- */
// How big it is after n scoops. The first ones show at once, and near the end each adds a little less.
export const sizeOf=n=>{const t=clamp(n/FULL);return {h:1.9*t**.62,angle:17+14*t**.8,width:1.7+.9*t};};
/* The booter as a side hit (`hits` in roam.js): an arc up to the lip, cut away steeply behind it, and the hill itself to land on. The lip stays where it is
   and the ramp grows back up the hill from it. */
export function booter(site){
  const {h,angle,width}=sizeOf(site.n), c=Math.cos(site.way), n=Math.sin(site.way), a=angle*pi/180, lip=h/Math.tan(a/2), R=h/(1-Math.cos(a)), end=lip+.3+h*.8;
  return {kind:'jump',dug:site,t:null,h,angle,width,lip,R,late:0,knuckle:1e4,end,way:site.way,c,n,s:site.s-lip*c,x:site.x-lip*n,name:'Booter',
    shape(d){if(d<=0||d>=end)return 0;if(d<=lip)return R-Math.sqrt(Math.max(0,R*R-d*d));return h*(1-ease((d-lip-.12)/(end-lip-.12)));}};
}
const RUNIN=n=>5+11*clamp(n/FULL); // metres of snow stamped flat on the way up to it, so you keep your speed
const along=(f,s,x)=>{const a=s-f.s, b=x-f.x;return [a*f.c+b*f.n,b*f.c-a*f.n];};
const BIN=24, key=(s,x)=>Math.floor(s/BIN)*8192+Math.floor(x/BIN)+4096, NONE=[];
/* Everything dug on one mountain. roam.js asks it how high the snow is and how firm, wherever you are. `rev` goes up with every change. */
export function makeWorks(){
  const sites=new Map(), shapes=new Map(), bins=new Map();let rev=0;
  const box=(site,pts=site.p)=>{
    if(site.k==='trail'){const S=pts.map(q=>q[0]), X=pts.map(q=>q[1]), m=LANE+1.2;return [Math.min(...S)-m,Math.max(...S)+m,Math.min(...X)-m,Math.max(...X)+m];}
    const f=shapes.get(site.id), m=f.width/2+3, a=-RUNIN(site.n)-2, b=f.end+2, S=[], X=[];for(const u of [a,b])for(const v of [-m,m]){S.push(f.s+u*f.c-v*f.n);X.push(f.x+u*f.n+v*f.c);}
    return [Math.min(...S),Math.max(...S),Math.min(...X),Math.max(...X)];
  };
  function file(){
    bins.clear();for(const site of sites.values()){const [s0,s1,x0,x1]=site.box;for(let i=Math.floor(s0/BIN);i<=Math.floor(s1/BIN);i++)for(let j=Math.floor(x0/BIN);j<=Math.floor(x1/BIN);j++){const k=i*8192+j+4096;bins.has(k)?bins.get(k).push(site):bins.set(k,[site]);}}
    works.hits=[...shapes.values()];works.list=[...sites.values()];
  }
  const near=(s,x)=>bins.size?bins.get(key(s,x))||NONE:NONE;
  const works={hits:[],list:[],get rev(){return rev;},near,shape:id=>shapes.get(id),get:id=>sites.get(id),
    put(site){if(site.k==='booter')shapes.set(site.id,booter(site));Object.defineProperty(site,'box',{value:null,writable:true,configurable:true});site.box=box(site);Object.defineProperty(site,'tail',{value:site.k==='trail'?box(site,site.p.slice(-9)):null,writable:true,configurable:true}); // while a trail grows only its end has changed
      Object.defineProperty(site,'rev',{value:++rev,writable:true,configurable:true});sites.set(site.id,site);file();return site;},
    drop(id){if(!sites.delete(id))return false;shapes.delete(id);rev++;file();return true;},
    load(list){sites.clear();shapes.clear();rev++;for(const o of list)works.put(o);file();},
    // How firm somebody made the snow: 1 is untouched, 0 is stamped flat.
    firm(s,x){
      let k=1;for(const o of near(s,x)){
        if(o.k==='trail'){let d=1e9;for(let i=1;i<o.p.length;i++){const [a,b]=o.p[i-1], [c,e]=o.p[i], u=c-a, v=e-b, l=u*u+v*v||1, t=clamp(((s-a)*u+(x-b)*v)/l);d=Math.min(d,Math.hypot(s-a-u*t,x-b-v*t));}k=Math.min(k,ease((d-LANE+.25)/.7));continue;}
        const f=shapes.get(o.id), [u,v]=along(f,s,x), r=RUNIN(o.n);if(u<-r-.5||u>f.end+1.9)continue;const w=.22*Math.sin(u*1.9+f.s)+.14*Math.sin(u*4.3+f.x)+.1*Math.sin(v*3.1); // boots leave a ragged edge
        k=Math.min(k,Math.max(ease((Math.abs(v)-f.width/2-.95-w)/1.35),1-ease(Math.min((u+r+w)/3,(f.end+1.4+w-u)/1.4))));
      }return k;
    }};
  return works;
}

/* ---------- where you can ---------- */
export const lipAhead=2.4; // metres in front of you when you start
/* Can a booter stand with its lip here? Gives back '' or what is wrong, in words for the player. */
export function spotFor(course,s,x,way){
  if(!course?.open||!course.works)return 'You can only dig on an open mountain';
  const c=Math.cos(way), n=Math.sin(way), at=(u,v=0)=>[s+u*c-v*n,x+u*n+v*c], y=u=>course.ground(...at(u));
  if(course.span&&(s<course.span[0]+20||s>course.span[1]-30||course.room(s,x)!==x))return 'Too close to the edge of the map';
  for(const u of [-10,-4,0,5]){const e=course.near(...at(u),null,true);if(e&&e.edge<2)return 'Not on a groomed trail. Go further off to the side';}
  if(course.busy?.(s,x))return 'Too close to a lift or a building';
  if((y(0)-y(16))/16<.1)return 'Face down the hill. You need a slope to land on';
  if((y(-12)-y(0))/12<-.04)return 'Face down the hill. You need speed to hit it';
  for(const o of course.around(s,x,30)){const u=(o.s-s)*c+(o.x-x)*n, v=Math.abs((o.x-x)*c-(o.s-s)*n);if(u>-13&&u<26&&v<(u>4?1.8:1.5)+(o.r||.3))return 'There is a tree in the way';}
  for(const f of course.jibsAt?.(s,x)||[]){const v=Math.abs((s-f.s)*f.n-(x-f.x)*f.c), u=(s-f.s)*f.c+(x-f.x)*f.n;if(u>-22&&u<f.end+14&&v<4)return 'Too close to a rail or a log';}
  for(const h of course.hits)if(!h.dug&&Math.hypot(h.s+h.lip*h.c-s,h.x+h.lip*h.n-x)<(h.giant?40:12))return 'There is already a jump here';
  for(const h of course.works.hits){const [u,v]=along(h,s,x);if(u>-7&&u<h.end+8&&Math.abs(v)<h.width/2+2.2)return 'Too close to another booter';}
  return '';
}
// The booter you could shovel more snow onto from where you stand.
export function beside(works,s,x,far=2.6){let best=null, least=far;for(const f of works.hits){const [u,v]=along(f,s,x), a=Math.max(-u-1,0,u-f.end), b=Math.max(0,Math.abs(v)-f.width/2), d=Math.hypot(a,b);if(d<least){least=d;best=f;}}return best;}
/* Where to stand and dig: at the side of the ramp, near the lip or further back, on either side. */
export function stances(f){const v=f.width/2+.85;return [[f.lip-.45,1],[f.lip-.45,-1],[Math.max(.3,f.lip*.45)-.6,1],[Math.max(.3,f.lip*.45)-.6,-1]].map(([u,k])=>({s:f.s+u*f.c-k*v*f.n,x:f.x+u*f.n+k*v*f.c,way:wrap(f.way-k*pi/2+k*.35)}));}

/* ---------- how it looks ----------
   One scoop, in shares of your height from the ground under you (x left, y up, z ahead). The right hand is on the grip and the left one low on the shaft.
   [when, left hand, right hand, how far bent over, how far the hips drop, turned to the left, tilt, how much snow is on the blade] */
const STROKE=[
  [0,   [-.05,.33,.33],[-.15,.55,.13],.86,.05,-.28,.04,0],
  [.17, [-.06,.24,.40],[-.17,.46,.18],1.12,.09,-.34,.06,0],
  [.27, [-.05,.25,.38],[-.18,.42,.12],1.08,.09,-.32,.06,1],
  [.48, [.00,.46,.35],[-.16,.45,.08],.58,.03,-.08,.02,1],
  [.64, [.13,.63,.34],[-.06,.52,.13],.30,0,.30,-.05,.9],
  [.72, [.14,.62,.33],[-.05,.55,.14],.32,0,.32,-.05,0],
  [1,   [-.05,.33,.33],[-.15,.55,.13],.86,.05,-.28,.04,0]];
export function stroke(t){
  t=((t%1)+1)%1;let i=1;while(i<STROKE.length-1&&STROKE[i][0]<t)i++;const a=STROKE[i-1], b=STROKE[i], k=ease((t-a[0])/(b[0]-a[0])), m=j=>mix(a[j],b[j],k), v=j=>a[j].map((q,n)=>mix(q,b[j][n],k));
  return {left:v(1),right:v(2),lean:m(3),drop:m(4),twist:m(5),tilt:m(6),load:mix(a[7],b[7],clamp((t-a[0])/(b[0]-a[0])))};
}
// Adds it to somebody standing on their own feet. `b` is the body onfoot.js gives, and you get a changed copy (as in lounge.js).
export function shovelling(p,b){
  const k=ease(p.spadeK||0), out={...b,hip:[...b.hip],hands:b.hands.map(h=>[...h]),feet:b.feet.map(f=>[...f])}, c=ease(p.spade||0)*(1-k), to=(i,at,w)=>{out.hands[i]=out.hands[i].map((v,j)=>mix(v,at[j],w));};
  if(c>0){to(1,[out.hip[0]-.155,out.hip[1]+.045+.006*Math.sin(p.stride||0),out.hip[2]+.16],c);out.fold=[out.fold?.[0]||0,Math.max(out.fold?.[1]||0,c)];} // over the right shoulder while you walk
  if(k>0){
    const o=stroke(p.spadeT);out.hip[1]=mix(out.hip[1],out.hip[1]-o.drop,k);out.hip[2]-=.05*o.lean*k;out.lean=mix(out.lean,o.lean,k);out.twist=mix(out.twist,o.twist,k);out.tilt=mix(out.tilt,o.tilt,k);out.look=mix(out.look,-.3*o.twist,k);out.nod=mix(out.nod,.12-.35*o.lean,k);
    to(0,o.left,k);to(1,o.right,k);out.fold=[k,k];
    out.feet[0][0]+=.035*k;out.feet[1][0]-=.035*k;out.feet[0][2]+=.06*k;out.feet[1][2]-=.05*k;
  }
  return out;
}

/* ---------- what is saved and sent ---------- */
const ID=/^[a-z0-9]{6,12}$/, num=(v,m=1e5)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<m, cm=v=>Math.round(v*100)/100;
/* Only what a site may hold, or null. For saved ones and for what comes over the network alike, on the phone and on the server. */
export function clean(o){
  if(!o||typeof o!=='object'||typeof o.id!=='string'||!ID.test(o.id))return null;
  if(o.k==='booter')return num(o.s)&&num(o.x)&&num(o.way,7)&&Number.isInteger(o.n)&&o.n>0&&o.n<=FULL?{id:o.id,k:'booter',s:cm(o.s),x:cm(o.x),way:Math.round(o.way*1e3)/1e3,n:o.n}:null;
  if(o.k!=='trail'||!Array.isArray(o.p)||o.p.length<2||o.p.length>LONG||!o.p.every(q=>Array.isArray(q)&&num(q[0])&&num(q[1])))return null;
  return o.p.every((q,i)=>!i||Math.hypot(q[0]-o.p[i-1][0],q[1]-o.p[i-1][1])<STEP*3)?{id:o.id,k:'trail',p:o.p.map(q=>[cm(q[0]),cm(q[1])])}:null;
}
const fresh=()=>{let t='';while(t.length<8)t+=Math.random().toString(36).slice(2,10);return t.slice(0,8);};

/* ---------- walking up to it ----------
   A few steps to a place in `list`, then a turn to face the way it says. `post` remembers which place is yours and where you are. True once you stand there. */
function go(p,o,post,dt,course){
  post.at||={s:p.s,x:p.x};const at=post.at, ds=o.s-at.s, dx=o.x-at.x, d=Math.hypot(ds,dx), walks=d>.09&&(!(p.spadeK>.05)||d>.6), by=Math.min(d,(walks?1.5:.35)*dt);
  if(d>1e-6){at.s+=ds/d*by;at.x+=dx/d*by;}
  const way=d>.4?Math.atan2(dx,ds):o.way, off=wrap(way-(p.base||0)-p.turn);p.turn+=off*(1-Math.exp(-8*dt));p.yaw=p.turn;p.v=walks?1.4:d>.05?.25:0;p.stride=(p.stride||0)+(walks?dt*5.7:d>.05?dt*3:0);
  p.s=at.s;p.x=at.x;p.y=course.height(p.s,p.x);return !walks&&Math.abs(off)<.25;
}
function toil(p,f,post,dt,course,others){
  const list=stances(f);if(post.n===undefined){const far=o=>Math.hypot(o.s-p.s,o.x-p.x)+(others.some(q=>q!==p&&Math.hypot(q.s-o.s,q.x-o.x)<.8)?50:0);post.n=list.reduce((b,o,i)=>far(o)<far(list[b])?i:b,0);} // the place moves out as the pile grows
  return go(p,list[post.n],post,dt,course);
}
const stroking=(p,digs,dt)=>{p.spadeK=clamp((p.spadeK||0)+(digs?dt:-dt)*4);if(digs&&p.spadeK>.6)p.spadeT+=dt/SCOOP;else if(!p.spadeK)p.spadeT=0;};
/* Your crew (squad.js) lend a hand: they step out, dig on the other side of the pile, and go back to their skis when it is done. `job` is what they are at,
   and null once they are back. `f` is the booter, or null when there is nothing more to do. `quick` ends it at once, because you have ridden off. */
export function helpOut(p,job,f,dt,course,others,quick=false){
  if(!job){if(!f)return null;job={home:{s:p.s,x:p.x,way:wrap((p.base||0)+p.turn)},post:{}};p.foot=true;p.haul=0;p.fix=null;p.edge=p.slash=p.brake=p.gas=p.move=0;p.spadeT=Math.random()*.8;}
  p.surface='snow';p.time=(p.time||0)+dt;p.sway=(p.sway||0)+dt*2.8;p.wade=0;
  if(f&&!job.back&&!quick){p.spade=clamp((p.spade||0)+dt*3);stroking(p,toil(p,f,job.post,dt,course,others),dt);return job;}
  if(!job.back){job.back=true;job.post={};}p.spade=clamp(p.spade-dt*1.6);stroking(p,false,dt);
  const o={...job.home}, there=go(p,o,job.post,dt,course)&&Math.hypot(p.s-o.s,p.x-o.x)<.12;if(there||quick){Object.assign(p,{s:o.s,x:o.x,y:course.height(o.s,o.x),foot:false,v:0,...SPADE});return null;}
  return job;
}

/* ---------- you and your shovel ----------
   `where()` is the mountain you are on, `able()` says whether digging is possible just now, `send(m)` passes a change on to friends, `spray(f,k)` throws snow
   onto a booter, `helpers()` is how many hands of the crew are digging too, `store` is localStorage or something like it. */
export function makeDigger({P,course,where=()=>'',able=()=>true,say=()=>{},send=()=>{},thrown=()=>{},heardCut=()=>{},helpers=()=>0,store=null}){
  const SAVED='steez-dug', book={};           // every mountain you have been on: {id: site}. `mine` marks what you dug or helped to dig
  let on=null, out=false, line=null, post=null, pushed=0, was=null, mountain='', extra=0;
  try{const all=JSON.parse(store?.getItem(SAVED)||'{}');for(const run in all)if(Array.isArray(all[run]))for(const o of all[run]){const site=clean(o);if(site)(book[run]||={})[site.id]=tag(site,true,'');}}catch{}
  function tag(site,mine,by){for(const [k,v] of [['mine',mine],['by',by]])Object.defineProperty(site,k,{value:v,writable:true,configurable:true});return site;}
  function save(){try{store?.setItem(SAVED,JSON.stringify(Object.fromEntries(Object.entries(book).map(([run,all])=>[run,Object.values(all).filter(o=>o.mine)]).filter(([,l])=>l.length))));}catch{}}
  const here=()=>book[where()]||={}, works=()=>course()?.works, tall=n=>sizeOf(n).h.toFixed(1);
  // A new mountain: what was dug there is still there.
  function visit(){const w=works();if(!w||was===w)return;was=w;mountain=where();w.load(Object.values(here()));stop();line=null;}
  const push=(site,add=0)=>send({run:where(),site:clean(site),add});
  function keep(site){const all=Object.values(here()).filter(o=>o.mine&&o.k===site.k&&!o.by);while(all.length>KEEP[site.k]){const old=all.shift();if(old===site)continue;remove(old);}save();}
  function remove(site){delete here()[site.id];works()?.drop(site.id);if(on===site.id)stop();if(line===site)line=null;save();send({run:where(),gone:site.id});}
  function scoop(k=1){
    const site=works()?.get(on);if(!site)return stop();const n=Math.min(FULL,site.n+k), add=n-site.n;if(!add)return stop();
    site.n=n;site.mine=true;works().put(site);thrown(works().shape(site.id),k);push(site,add);save();
    if(n>=FULL){stop();say(`${tall(n)} metre booter. Click in and send it`,3);}else say(`${tall(n)} metres high`,1.6);
  }
  function stop(){on=null;post=null;}
  const placed=()=>{const way=wrap((P.base||0)+P.turn);return {s:P.s+lipAhead*Math.cos(way),x:P.x+lipAhead*Math.sin(way),way};};
  function begin(){
    if(!out||line)return;const f=beside(works(),P.s,P.x);
    if(f){if(f.dug.n>=FULL)return say('It is as big as it gets',1.8);on=f.dug.id;}
    else{
      const o=placed(), no=spotFor(course(),o.s,o.x,o.way);if(no)return say(no,2.4);
      const site=tag(clean({id:fresh(),k:'booter',...o,n:1}),true,'');here()[site.id]=site;works().put(site);keep(site);push(site,0);on=site.id;
    }
    pushed=0;post=null;P.jog=P.run=false;
  }
  function pack(){
    if(line){const done=line;line=null;if(done.p.length<3)remove(done);else{save();push(done);say('Trail packed',1.6);}return;}
    if(course().near(P.s,P.x,null,true)?.edge<1)return say('This snow is packed already',1.8);
    line=tag({id:fresh(),k:'trail',p:[[cm(P.s),cm(P.x)],[cm(P.s+.05),cm(P.x)]]},true,'');here()[line.id]=line;works().put(line);keep(line);say('Walk where you want the trail',2.2);
  }
  function treading(){
    const p=line.p, last=p[p.length-2], end=p[p.length-1];end[0]=cm(P.s);end[1]=cm(P.x);
    if(Math.hypot(P.s-last[0],P.x-last[1])<STEP)return;
    works().put(line);if(p.length>=LONG||course().near(P.s,P.x,null,true)?.edge<-1){pack();return;}
    p.push([cm(P.s),cm(P.x)]);if(p.length%5===0)push(line);
  }
  function away(){if(line)pack();stop();out=false;}
  return {visit,begin,pack,stop,scoop,away,remove,
    get out(){return out;},get on(){return on;},get packing(){return !!line;},get site(){return on?works()?.get(on):null;},
    take(){visit();if(P.haul||!able()||!works())return;out=true;say('Face down the hill where you want the lip, then dig',3);},
    // Where the booter would go, while you look for a place. `no` is why it can't.
    plan(){if(!out||on||line||!P.foot||P.v>2.2||beside(works(),P.s,P.x))return null;const o=placed();return {...o,no:spotFor(course(),o.s,o.x,o.way)};},
    /* Every frame, right after the walk. */
    step(dt){
      if(!(dt>0))return;visit();const w=works();
      if(out&&(!w||!able()||!P.foot||P.tumble>0||P.haul||P.fix))away();
      P.spade=clamp(P.spade+(out?dt:-dt)*3.2);
      if(line)treading();
      let digs=false;
      if(on){
        const f=w.shape(on), stick=Math.hypot(P.move||0,P.gas||0);if(!f){stop();}
        else if(pushed>.25&&stick>.35)stop(); // any push of the stick and you are walking again
        else{
          pushed=stick<.2?pushed+dt:pushed;
          digs=toil(P,f,post||={},dt,course(),(P.others||[]));
        }
      }
      const before=Math.floor(P.spadeT+1-THROWN), cut=Math.floor(P.spadeT+.9);stroking(P,digs,dt);if(digs&&Math.floor(P.spadeT+.9)>cut)heardCut();
      if(digs&&Math.floor(P.spadeT+1-THROWN)>before){extra+=.6*helpers();const more=Math.floor(extra);extra-=more;scoop(1+more);}
    },
    /* The buttons. The first is the big one. */
    acts(p){
      if(!p?.foot||p.haul||!works()||!able()||p.hang||p.item)return [];
      if(on)return [{id:'dig',label:'Stop digging',icon:'stand',rank:7,run:stop}];
      if(!out)return [{id:'spade',label:'Take out your shovel',icon:'shovel',rank:2,run:()=>this.take()}];
      const f=beside(works(),p.s,p.x), mine=f&&f.dug.mine&&!f.dug.by;
      if(line)return [{id:'pack',label:'Finish the trail',icon:'flag',rank:7,run:pack}];
      return [...f&&f.dug.n>=FULL?[]:[{id:'dig',label:f?'Dig more':'Build a booter',icon:'shovel',rank:7,run:begin}],
        ...mine?[{id:'flat',label:'Knock it down',icon:'drop',rank:3.4,run:()=>{remove(f.dug);say('Back to flat snow',1.6);}}]:[{id:'pack',label:'Pack a trail',icon:'run',rank:3.6,run:pack}],
        {id:'spade',label:'Put the shovel away',icon:'carry',rank:3.2,run:away}];
    },
    /* A change from a friend. Two of you can dig on the same pile: every scoop counts. */
    heard(m,by=''){
      if(typeof m?.run!=='string'||m.run.length>950)return null;const all=book[m.run]||={}, live=m.run===where()?works():null;
      if(m.gone){const o=all[m.gone];if(!o||!o.by)return null;delete all[o.id];live?.drop(o.id);if(on===o.id)stop();if(o.mine)save();return null;}
      const site=clean(m.site);if(!site)return null;const old=all[site.id], add=Number.isInteger(m.add)?clamp(m.add,0,4):0;
      if(!old&&Object.keys(all).length>=150)return null;
      if(old&&old.k!==site.k)return null;
      if(old){if(old.k==='booter'){const n=Math.min(FULL,Math.max(old.n+add,site.n));if(n===old.n)return null;old.n=n;}else if(site.p.length>=old.p.length&&old!==line)old.p=site.p;else return null;}
      const o=old||tag(site,false,by||'A friend');all[o.id]=o;live?.put(o);if(o.mine)save();return {site:o,fresh:!old,add,live:!!live};
    },
    // All you dug here, for a friend who has just come.
    tell(){for(const o of Object.values(here()))if(o.mine)push(o);},
    // Riding with friends is over: what was theirs goes with them, unless you dug on it too.
    alone(){for(const run in book)for(const o of Object.values(book[run]))if(!o.mine){delete book[run][o.id];if(run===where())works()?.drop(o.id);}},
    nameOf:site=>site.by?`${site.by}’s booter`:'Your booter'};
}
