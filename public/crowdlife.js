/* People living next to you on the mountain: they are solid, they notice what you do, they say so in a bubble, and they throw snowballs.
   social.js remembers, bump.js has the knocks, snowball.js the flight and chatter.js the words. This puts them together once a frame.
   Nothing in here steers you or turns the camera. A person is {id, name, p (s, x, y, v ...), tall, b (a rider on the hill) or f (someone at the base)}. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {contact,limitOf,low,motion,takes} from './bump.js';
import {bumped} from './freeride.js';
import {hard} from './help.js';
import {hillId} from './social.js';
import {POCKETS,PACK,R,FAR,aimed,makeBalls,throwFrom,wild} from './snowball.js';
import {SAY,line,memory,reason} from './chatter.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), TOSS=.62, LET=.5, OUT=9, STEADY=.8, ROLLING=4, OUCH=.75; // seconds a throw takes, when the ball leaves the hand, seconds somebody waits for your answer, until a held throw is as good as it gets, to scrape one together while you ride, and flinching from a hit
// How much people talk: seconds of quiet before small talk, seconds between two people reacting to you, and how near somebody has to be to say hello (m).
const QUIET=20, LOUD=6, NEAR=7;
export const ASKS=['Why’d you throw that?','Sorry about that','Throw one back'];

export function makeCrowdLife({P,scene,host,social,spot,side=()=>1,spray,course,tall=()=>1.75,ground,hurtBase=null,splat=()=>{},quiet=()=>false,rand=Math.random}){
  /* ---------- drawing: balls and bubbles ---------- */
  const balls=makeBalls(), mesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(R,1),new THREE.MeshStandardMaterial({color:'#f7fbff',roughness:.9}),16), place=new THREE.Object3D();mesh.frustumCulled=false;mesh.count=0;mesh.castShadow=true;scene.add(mesh);
  const pool=host?Array.from({length:2},()=>{const el=document.createElement('q'), n=document.createElement('b'), t=document.createElement('span');n.translate=false;el.className='bubble';el.hidden=true;el.append(n,t);host.append(el);return {el,n,t,who:null,left:0};}):[];
  // Who your snowball would go to: a small ring on them. (`u`, because an empty `i` in there is hidden.)
  const ring=host?document.createElement('u'):null;if(ring){ring.className='aim';ring.hidden=true;host.append(ring);}
  const on={solid:true,bubbles:true,balls:true};
  let clock=0, calm=0, loud=0, people=[], feat=null, pocket=POCKETS, packing=0, cool=0, feud=8, fun=20, ask=null, wasDown=false, fell=0, settled=null, mode='', known='', blame=-99;
  const notes=new Map(), hits=new Map(), later=[], after=(t,run)=>later.push({t:clock+t,run});
  const note=o=>{let n=notes.get(o.id);if(!n)notes.set(o.id,n={hey:-99,saw:-99,cut:-99,side:0,sideAt:-99,wayAt:0,wait:0,helped:false,pass:-99});return n;};
  const where=()=>known, way=p=>(p.base||0)+p.turn, far=o=>Math.hypot(o.p.s-P.s,o.p.x-P.x);
  const up=p=>[course().centre(p.s)+p.x,p.y,p.s];
  /* Somebody says something. Mostly the mountain is quiet: small talk (nothing passed) waits for a long gap and an empty picture.
     `now` is about something that just happened between you, and still leaves LOUD seconds between two people. `asked` answers what you did to them yourself, so it always comes. Never more than two at once. */
  const seen=o=>!host||!!spot(up(o.p)[0],o.p.y+o.tall,up(o.p)[2]);
  function say(o,text,{now=false,asked=false}={}){
    if(!text||!on.bubbles||mode==='off')return false;const busy=pool.filter(b=>b.left>0);
    if(!asked&&(now?loud>0&&!busy.some(b=>b.who.id===o.id):busy.length||calm>0||quiet()))return false;
    const b=busy.find(b=>b.who.id===o.id)||pool.find(b=>!(b.left>0))||busy.sort((a,b)=>a.left-b.left)[0];if(!b)return true;
    b.who=o;b.left=2.4+text.length*.06;b.el.classList.toggle('cross',social.gauge(o.id)<-.06);b.n.textContent=o.name;b.t.textContent=text;calm=QUIET;loud=LOUD;return true;
  }
  function draw(){
    const put=[], aside=[0,0], H=host?.clientHeight||600, W=host?.clientWidth||900; // boxes already on the picture: [left, top, right, bottom]
    const size=b=>{if(b.size!==b.el.className+b.t.textContent+b.n.hidden+W){b.size=b.el.className+b.t.textContent+b.n.hidden+W;b.w=b.el.offsetWidth;b.h=b.el.offsetHeight;}};
    for(const b of pool){if(!(b.left>0)){if(!b.el.hidden)b.el.hidden=true;continue;}
      const [x,,z]=up(b.who.p), at=spot(x,b.who.p.y+b.who.tall*(low(b.who.p)?.75:1.12)+(b.who.tagged?.5:.2),z), c=b.el.classList;b.el.hidden=false;c.toggle('last',b.left<.3);
      // Somebody you can't see: their bubble waits at the edge of the picture, on their side. Otherwise it sits over their head, above any other bubble there.
      b.n.hidden=!!at&&!!b.who.tagged;c.toggle('left',!at&&side(x,z)<0);c.toggle('right',!at&&!c.contains('left'));
      b.at=at;size(b);if(at)continue;
      const l=c.contains('left'), y=Math.max(H*.34,W>=900&&H>600?278:0)+aside[l?0:1];aside[l?0:1]+=b.h+14;b.el.style.translate=`0 ${y.toFixed(1)}px`;put.push(l?[18,y,18+b.w,y+b.h]:[W-18-b.w,y,W-18,y+b.h]);}
    for(const b of pool){if(!(b.left>0)||!b.at)continue;const x=b.at[0]-b.w/2;let y=b.at[1]-12;for(let i=0;i<3;i++)for(const o of put)if(x<o[2]+6&&x+b.w>o[0]-6&&y-b.h<o[3]+14&&y>o[1]-14)y=o[1]-14;// No room left under the buttons at the top: this one waits.
      const top=W<600?212:W>=900&&H>600?165:58;if(y<b.at[1]-12&&y-b.h<top){b.el.hidden=true;continue;}y=Math.max(b.h+top,y);put.push([x,y-b.h,x+b.w,y]);b.el.style.translate=`${x.toFixed(1)}px ${(y-b.h).toFixed(1)}px`;}
    const o=ring&&(lock?.o||kept()||(ready()&&pocket>0&&!P.hang?target():null)), at=o&&far(o)<FAR&&spot(up(o.p)[0],o.p.y+o.tall*(low(o.p)?.35:.66),up(o.p)[2],true);if(ring){ring.hidden=!at;ring.className='aim'+(lock?' lock':P.foot||P.v<3?'':' soft')+(got>clock?' got':'');ring.style.setProperty('--k',steady().toFixed(2));if(at)ring.style.translate=`calc(${at[0].toFixed(1)}px - 50%) calc(${at[1].toFixed(1)}px - 50%)`;}
    let n=0;for(const b of balls.list){place.position.set(...b.at);place.updateMatrix();mesh.setMatrixAt(n++,place.matrix);}mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  }

  /* ---------- bodies ---------- */
  const id=(a,b)=>a+'|'+b, fresh=(k,t=1)=>{if((hits.get(k)??-99)>clock-t)return false;hits.set(k,clock);return true;};
  function touch(o,dt,soft){
    const q=o.p, hit=contact(P,q,dt,motion(P),o.f?[q.v*Math.cos(q.way||0),q.v*Math.sin(q.way||0),0]:motion(q));if(!hit)return;
    if(P.foot&&hit.hard<2.6){if(!o.f&&!o.away)apart(q,hit,dt);return;}
    if(hit.hard<.8){if(!o.away&&!P.foot)apart(q,hit,dt);return;}
    if(!fresh(o.id,.9))return;
    // Whose fault: whoever came from uphill, or out of the air, or faster if they were level.
    const mine=motion(P), his=motion(q), toward=mine[0]*hit.ns+mine[1]*hit.nx, back=-(his[0]*hit.ns+his[1]*hit.nx), my=hit.over==='a'||hit.over!=='b'&&toward>=back;
    const me=takes(P,hit,limitOf(hard(P,'balance')),{soft}), them=takes(q,hit,4.2,{soft}), says=hit.over==='a'?'Landed on '+o.name:my?'Into '+o.name:o.name+' ran into you';
    bumped(P,course(),hit,-1,me,me==='down'?says:'');
    if(!o.away){if(o.f)hurtBase?.(o.f,them,hit);else bumped(q,course(),hit,1,them);}
    if(o.b)o.b.hitAt=clock;
    if(my)blame=clock;const what=hit.over==='a'?'land':them==='down'?'crash':'bump';
    if(my&&!soft){social.did(o.id,what,{name:o.name,where:where()});say(o,line(SAY[what],{},rand),{now:true});}
    else say(o,line(my?SAY.bump:SAY.mine,{},rand),{now:true});
  }
  // Too close and going the same way: they make room, you don't.
  function apart(q,hit,dt){const c=course(), by=Math.min(1.6*dt,Math.max(0,.64-hit.gap));if(!(by>0)||q.surface==='air'||q.rail||q.doing)return;const s=q.s+hit.ns*by, x=q.x+hit.nx*by;if(c.block?.(s,x))return;q.s=s;q.x=c.open||!c.room?x:c.room(s,x,q.x,q.y);}
  // Nor do they stand inside one another.
  function among(dt){const l=people.filter(o=>o.b&&!o.away&&o.p.surface!=='air');for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i].p, b=l[j].p, ds=b.s-a.s, dx=b.x-a.x, d=Math.hypot(ds,dx);if(d<.6&&d>.01&&Math.abs(a.y-b.y)<1.5)apart(b,{gap:d,ns:ds/d,nx:dx/d},dt);}}

  /* ---------- what they notice ---------- */
  // You come across in front of somebody who is already going, close enough that they have to do something about it.
  function snaked(o,n,dt){
    const q=o.p;if(o.b?.lead&&o.b.hold||q.v<4.5||q.tumble>0||P.tumble>0||P.foot||P.v<2.5||Math.abs(P.y-q.y)>2.5)return;
    const w=way(q), c=Math.cos(w), s=Math.sin(w), a=P.s-q.s, e=P.x-q.x, u=a*c+e*s, v=e*c-a*s;
    if(Math.abs(v)>1.7||u<.2){n.side=Math.sign(v)||1;n.sideAt=clock;n.wayAt=w;return;}
    if(clock-n.sideAt>1.1||clock-n.sideAt<.03||Math.abs(v)>.95||clock-n.cut<18||Math.abs(wrap(w-n.wayAt))>.35)return;
    const m=way(P), along=P.v*Math.cos(m-w), across=P.v*Math.sin(m-w), jump=!course().open&&course().features.some(f=>f.kind==='jump'&&f.s-q.s>3&&f.s-q.s<48&&Math.abs(f.x-q.x)<(f.w||f.width||4)/2+1.5);
    if(along<.3*P.v||Math.abs(across)<1||u>q.v*(jump?1.25:.8)+1.5)return;
    n.cut=clock;n.wait=.7;const what=jump?'cut':'snake', first=social.heat(o.id)<.3&&social.gauge(o.id)>-.06;social.did(o.id,what,{name:o.name,where:where()});say(o,line(SAY[what],{},rand),{now:true});
    // It happens. The first time, a good half of them brush it off.
    if(first&&rand()<.55)after(3.2,()=>{if(o.p.tumble>0)return;social.evened(o.id);say(o,line(SAY.brush,{},rand),{now:true});});
  }
  function notice(dt,lively){
    // Something good right in front of them.
    const f=P.feat;if(f&&f!==feat){if(feat!==null&&f.score>=260&&!(P.tumble>0)){const o=people.filter(o=>far(o)<20&&seen(o)&&!(o.p.tumble>0)).sort((a,b)=>far(a)-far(b))[0];if(o&&social.gauge(o.id)>-.3){const name=String(f.name||'').split(' · ')[0], short=name&&name.length<26?name:'';social.did(o.id,'nice',{name:o.name,where:where(),about:short});after(.5,()=>say(o,line(rand()<.5?SAY.niceOf:SAY.nice,{trick:short},rand)||line(SAY.nice,{},rand)));}}}feat=f||feat||0;
    // Snow thrown over somebody.
    if(P.surface==='snow'&&!P.foot&&P.v>5&&(P.brake||0)>.4&&Math.abs(P.slash||0)>.4){const w=way(P);for(const o of people){const d=far(o);if(d>3.4||d<.6||o.p.v>3||P.v-o.p.v<4||Math.abs(wrap(Math.atan2(o.p.x-P.x,o.p.s-P.s)-w))>1||!fresh(id('spray',o.id),15))continue;social.did(o.id,'spray',{name:o.name,where:where()});say(o,line(SAY.spray,{},rand),{now:true});}}
    // You went down: somebody asks. They went down: stopping for them is the kindest thing you can do.
    const down=P.tumble>0;if(down&&!wasDown)fell=clock+1.5;wasDown=down;
    if(fell&&clock>fell){fell=0;if(lively&&clock-blame>4){const o=people.filter(o=>far(o)<12&&!(o.p.tumble>0)&&social.gauge(o.id)>-.2).sort((a,b)=>far(a)-far(b))[0];if(o)say(o,line(SAY.down,{},rand));}}
    for(const o of people){const n=note(o), d=far(o);
      if(n.wait>0){n.wait-=dt;if(!o.away&&o.b&&o.p.surface==='snow')o.p.v=Math.max(2,o.p.v-7*dt);}
      if(o.b){snaked(o,n,dt);const lies=o.p.tumble>0||o.p.fell>0;if(lies&&!n.lay){n.lay=true;n.by=0;}if(n.lay&&d<6&&P.v<1.3&&!down){n.by+=dt;if(n.by>1.2&&!n.helped){n.helped=true;social.did(o.id,'help',{name:o.name,where:where()});say(o,line(SAY.help,{},rand),{asked:true});}}if(n.lay&&!lies&&d>12){n.lay=false;n.helped=false;}}
      if(!lively||!(d<(o.f?4:13))||o.p.tumble>0||down)continue;
      const g=social.gauge(o.id), rel=Math.abs(o.p.v-P.v);
      // Coming by from behind: they tell you which side, as you should.
      if(o.b&&o.p.v>P.v+2.2&&!P.foot&&d>3){const w=way(o.p), a=P.s-o.p.s, e=P.x-o.p.x, u=a*Math.cos(w)+e*Math.sin(w), v=e*Math.cos(w)-a*Math.sin(w);if(u>3&&u<12&&Math.abs(v)<3.4&&clock-n.pass>25&&fresh('pass',30)){n.pass=clock;say(o,line(Math.abs(v)<.6?SAY.watch:v>0?SAY.right:SAY.left,{},rand),{now:Math.abs(v)<.6});continue;}}
      if(calm>0||d>NEAR||clock-n.hey<150||rel>5||!seen(o))continue;
      if(o.f&&!P.foot&&P.v>4)continue;
      hello(o,n,g);
    }
  }
  function hello(o,n,g){
    const met=social.met(o.id), sore=social.sore(o.id), fond=social.fond(o.id);n.hey=clock;
    if(!met&&rand()<(o.f?.88:.75))return; // most strangers just ride by
    const days=social.saw(o.id,o.name), h=social.heat(o.id);let t='', used=null;
    if(sore&&h>.9&&clock-(n.cut)>40){used=sore;t=memory(sore,rand);}
    else if(g<-.22)t=line(SAY.cold,{},rand);
    else if(g<-.06)t=line(SAY.wary,{},rand);
    else if(days>.8&&met)t=line(SAY.ages,{},rand);
    else if(fond&&rand()<.7){used=fond;t=memory(fond,rand);}
    t||=line(g>.95?SAY.best:met?SAY.yo:SAY.hey,{},rand);
    if(say(o,t)){social.said(used);if(o.f&&g>-.06)o.f.hi=.9;}else n.hey=clock-120;
  }

  /* ---------- snowballs ---------- */
  const body=o=>{const at=up(o.p);return {at,tall:low(o.p)?.9:o.tall,who:o};}, YOU={id:'you',get p(){return P;},get tall(){return tall();}};
  const hand=(p,h,t)=>{const [x,y,z]=up(p), w=(p.way??way(p))+course().turned(p.s);return [x+.2*Math.sin(w),y+(low(p)?.6:1)*h*.95,z+.2*Math.cos(w)];};
  const way_=p=>p.way??way(p), vel=p=>{const w=(p.way??way(p))+course().turned(p.s);const d=way_(p);return [p.v*Math.sin(w),p.surface==='air'?p.vy||0:p.v>1?p.v*(ground(p.s+Math.cos(d)*.5,p.x+Math.sin(d)*.5)-ground(p.s,p.x))/.5:0,p.v*Math.cos(w)];}; // down the hill counts too, or a throw between two riders goes over
  // They wind up and let go. Whoever stands turns to you first.
  function toss(o,{k=.7,why=null}={}){
    const q=o.f||o.p;if(q.toss>0||q.tumble>0||q.fell>0)return false;q.toss=1e-3;q.tossHand=rand()<.12?1:-1;if(o.f&&!o.f.h)o.f.way=Math.atan2(P.x-q.x,P.s-q.s);
    after(TOSS*LET,()=>{if(q.tumble>0||mode!=='live')return;const from=hand(o.p,o.tall), [x,y,z]=up(P), v=throwFrom(vel(o.p),from,[x,y+tall()*(low(P)?.4:.68),z],vel(P));if(v)balls.throw(from,wild(v,k*(.5+far(o)/14),rand),o,why);});
    return true;
  }
  const able=o=>!o.away&&!(o.p.tumble>0)&&!(o.p.fell>0)&&o.p.surface!=='air'&&!o.p.rail&&!(o.f&&(o.f.staff||o.f.doing==='walk'||o.f.with||o.f.meeting));
  function feuds(dt){
    feud-=dt;fun-=dt;if(!on.balls||ask||P.tumble>0||P.rail||P.surface==='air'||P.fix||P.item||P.hang)return;const still=P.v<1.5, near=()=>people.filter(o=>able(o)&&far(o)>3.2&&far(o)<15&&Math.abs(o.p.v-P.v)<6);
    if(feud<0&&P.v<9){feud=.8;const o=near().find(o=>social.owes(o.id)&&rand()<(still?.4:.22));if(o){const why=social.owes(o.id);if(toss(o,{k:.45,why:{why,out:true}}))feud=28;return;}}
    if(fun<0&&still){fun=4;const o=near().find(o=>rand()<(social.gauge(o.id)>.3?.2:social.nature(o.id)==='joker'&&social.gauge(o.id)>-.1?.07:0));if(o&&toss(o,{k:.6,why:{why:null,out:true}}))fun=75;}
  }
  /* You throw one: at whoever is nearest to the middle of where you look, or straight ahead. `look` is how far the camera is turned from the way you face. */
  // Somebody you tapped on. The ring stays on them for a while, and a snowball goes to them.
  let focus=null, till=0;
  function pick(o,talks=false){focus=o;till=clock+(talks?18:12);if(talks)return;const g=social.gauge(o.id), n=note(o);n.hey=clock;social.saw(o.id,o.name);say(o,line(g<-.22?SAY.cold:g<-.06?SAY.wary:social.met(o.id)?SAY.yo:SAY.hey,{},rand),{asked:true});}
  const kept=()=>{if(focus&&(clock>till||!people.includes(focus)||far(focus)>30))focus=null;return focus;};
  function target(){const w=way(P)+course().turned(P.s)+(P.view||0);const f=kept();if(f&&aimed(hand(P,tall()),w,[{at:up(f.p),o:f}],1.3))return f;return aimed(hand(P,tall()),w,people.map(o=>({at:up(o.p),o})))?.o||null;}
  const ready=()=>on.balls&&mode==='live'&&!(cool>0||P.toss>0||P.tumble>0||P.fix||P.rail||P.surface==='air'||P.item||P.haul&&P.foot&&P.pole||P.sled>0);
  /* Hold the button and the ring stays on one person: it closes in, the camera keeps them in the picture (`aim`, world.js) and the throw gets better.
     Let go to throw. A quick tap throws right away, as ever. Nothing turns you, only your eyes, and only while you hold. */
  let lock=null, got=-9, run=0, ranAt=-99;
  const steady=()=>lock?.o?clamp((clock-lock.t)/STEADY):0;
  function hold(){if(!on.balls||mode!=='live')return false;lock={o:null,t:clock};seek();return true;}
  function seek(){
    if(!lock)return;const o=lock.o;if(o&&people.includes(o)&&far(o)<FAR*1.15&&!(P.tumble>0))return;lock.o=null;lock.t=clock;if(!ready()||P.hang)return;
    lock.o=kept()||target()||aimed(hand(P,tall()),way(P)+course().turned(P.s)+(P.view||0),people.map(o=>({at:up(o.p),o})),1.1)?.o||null;
  }
  function let_(){if(!lock)return false;seek();const k=steady(), o=lock.o;lock=null;return pitch(o,k);}
  function pitch(at=null,k=0){
    if(!ready())return false;
    if(pocket<1){Object.assign(P,{msg:'Out of snowballs. Packing more',ttl:2});return false;}
    pocket--;packing=0;cool=TOSS+.12;P.toss=1e-3;P.tossHand=-1;const o=at||target();
    after(TOSS*LET,()=>{if(P.tumble>0||mode!=='live')return;const from=hand(P,tall()), w=way(P)+course().turned(P.s)+(P.view||0);let v=null;if(o){const [x,y,z]=up(o.p);v=throwFrom(vel(P),from,[x,y+o.tall*(low(o.p)?.35:.66),z],vel(o.p));if(v)v=wild(v,(.12+far(o)*.028)*(1-.8*k),rand);}
      const ball=balls.throw(from,v||[13*Math.sin(w)+vel(P)[0],3.2,13*Math.cos(w)+vel(P)[2]],YOU,o);
      if(v)ball.lead={was:up(o.p),vel:vel(o.p),k:.4+.6*k};}); // a carve or a bump in the snow takes the ball along, all of it once you are locked on
    return true;
  }
  function struck(b,got){
    spray(b.at[0],b.at[1],b.at[2],got?4:2,b.vel[0]*.12,b.vel[2]*.12,.6,.25);splat(got?1:.35,b.at);const o=got?.who;
    if(!o){if(b.by===YOU)run=0;if(b.by===YOU&&b.to&&people.includes(b.to)&&rand()<.5)say(b.to,line(SAY.missed,{},rand),{asked:true});return;}
    if(o===YOU){
      splat(1,null);const from=b.by, why=b.to?.why||null;if(!(P.tumble>0)){shove(P,b);flinch(P,P,tall(),b);}
      // Out of nowhere: stand still and you can ask. Riding on, they shout it after you.
      if(b.to?.out){if(P.v<2.5){ask={o:from,why,left:OUT};after(OUT*.75,()=>{if(ask?.o===from)tell(from,why);});}else after(.9,()=>tell(from,why));}
      else if(rand()<.5)say(from,line(SAY.back,{},rand),{asked:true});return;
    }
    const head=flinch(o.f||o.p,o.p,o.tall,b);if(b.by!==YOU)return;
    if(o.b&&!o.away){shove(o.p,b);if(o.p.surface==='snow'&&!o.p.foot)o.p.v*=.92;}else if(o.f)o.f.hi=.4;
    // You see that it landed: the ring bursts, and a few in a row are counted.
    run=clock-ranAt<14?run+1:1;ranAt=clock;got=clock+.4;if(!(ask||P.tumble>0))Object.assign(P,{msg:run>1?`${run} in a row!`:head?`Right on the helmet, ${o.name}!`:`You got ${o.name}!`,ttl:1.5});P.struck=(P.struck||0)+1;
    const g=social.gauge(o.id), play=g>-.2;if(social.sore(o.id)&&social.heat(o.id)>1.6||!play)social.did(o.id,'ball',{name:o.name,where:where()});else social.did(o.id,'play',{name:o.name});
    say(o,line(play?SAY.hit:SAY.hitCold,{},rand),{asked:true});
    // Most people throw one back. That is the whole point.
    if(able(o)&&far(o)<16&&rand()<(play?.8:.55))after(.9+rand()*.9,()=>{if(able(o)&&far(o)<18&&mode==='live')toss(o,{k:.6});});
  }
  // A snowball never knocks anyone over. A little shake, and that is all.
  /* Whoever is hit shows it: the head snaps away or the body folds round it, and a hand goes up (flinching in freeride.js). `q` is who shows it. True if it was the head. */
  function flinch(q,p,high,b){
    const [x,y,z]=up(p), w=(p.way??way(p))+course().turned(p.s), at=(b.at[1]-y)/((low(p)?.75:1)*high), side=(b.at[0]-x)*Math.cos(w)-(b.at[2]-z)*Math.sin(w), front=-(b.vel[0]*Math.sin(w)+b.vel[2]*Math.cos(w));
    q.ouch=1e-3;q.ouchAt=at>.82?1:0;q.ouchSide=clamp(side/.2,-1,1);q.ouchFront=front>0?1:-1;return at>.82;
  }
  const shove=(p,b)=>{if(p.surface!=='snow'||p.rail||p.foot)return;p.pushS=(p.pushS||0)+.35*(rand()<.5?-1:1);p.pushA=(p.pushA||0)+.5;};
  function tell(o,why){if(ask?.o===o)ask=null;say(o,reason(why,rand),{asked:true});if(why){social.said(why);social.evened(o.id);after(3.4,()=>{if(rand()<.6)say(o,line(SAY.even,{},rand),{asked:true});});}}
  function answer(i){
    if(!ask)return false;const {o,why}=ask;ask=null;
    if(i===0)tell(o,why);else if(i===1){const hot=social.heat(o.id)>5;social.did(o.id,'sorry',{name:o.name});social.said(why);say(o,line(hot?SAY.sorryHot:SAY.sorry,{},rand),{asked:true});}
    else{if(why){social.said(why);social.evened(o.id);}pocket=Math.max(1,pocket);cool=0;pitch(o);}return true;
  }

  /* ---------- every frame ---------- */
  function step(dt,{hill=[],folk=[],trail='',live=true,match=null,online=false}={}){
    mode=live?'live':'off';if(!live){clear();return;}
    social.strangers(online);if(!online)social.advance?.();known=trail;if(!(dt>0)){draw();return;}clock+=dt;calm-=dt;loud-=dt;cool-=dt;
    people=hill.filter(b=>b.name&&!b.gone).map(b=>b.life||=({id:hillId(b.name),name:b.name,b,get p(){return b.p;},get away(){return !!b.by;},get tagged(){return !!b.el&&!b.el.hidden;},tall:(b.cm||175)/100}));
    for(const f of folk)if(f.who&&f.doing!=='in'){f.life||={id:f.who.id,name:f.who.name,f,p:f,tall:(f.look.cm||172)/100};f.y=f.high??ground(f.s,f.x);people.push(f.life);}
    for(let i=later.length;i--;)if(later[i].t<=clock)later.splice(i,1)[0].run();
    for(const q of [P,...people.map(o=>o.f||o.p)])if(q.toss>0){q.toss+=dt/TOSS;if(q.toss>=1)q.toss=0;}
    for(const q of [P,...people.map(o=>o.f||o.p)])if(q.ouch>0){q.ouch+=dt/OUCH;if(q.ouch>=1)q.ouch=0;}
    seek();
    if(on.solid&&!(P.sled>0)&&!P.fix&&!P.hang&&!P.wall&&!P.pipe)for(const o of people)if(Math.abs(o.p.s-P.s)<4&&!(o.f&&(o.f.h||o.f.up>.1||o.f.with||o.f.meeting||o.f.swing||o.f.staff||P.foot)))touch(o,dt,!!match);
    if(on.solid)among(dt);
    if(match){if(match.settled&&settled!==match){settled=match;results(match);}}
    notice(dt,!match&&P.surface!=='air');if(!match&&!online)feuds(dt);
    if(pocket<POCKETS&&!(P.toss>0)&&!P.rail&&P.surface!=='air'&&!(P.tumble>0)&&(packing+=dt)>(P.v<1.5?PACK:ROLLING)){packing=0;pocket++;}
    if(ask&&(ask.left-=dt)<0)ask=null;if(ask&&far(ask.o)>30)ask=null;
    for(const b of pool)if(b.left>0&&((b.left-=dt)<=0||!people.includes(b.who)))b.left=0;
    for(const b of balls.list)if(b.lead&&b.to?.p&&!(b.to.p.tumble>0)){const now=up(b.to.p), l=b.lead;for(let i=0;i<3;i++)b.at[i]+=clamp(now[i]-l.was[i]-l.vel[i]*dt,-.3,.3)*l.k;l.was=now;}
    if(balls.list.length)balls.step(dt,[body(YOU),...people.filter(o=>!(o.f?.up>1)).map(body)],(x,z)=>ground(z,x-course().centre(z)),struck);
    draw();
  }
  // After a contest everyone remembers how it went. Losing to you is no reason to be cross: they liked the contest.
  function results(m){const t=m.table?.(), me=t?.findIndex(o=>o.you);if(!t||me<0)return;const about=m.event?.name||'';t.forEach((o,i)=>{if(!o.you)social.did(hillId(o.name),i>me?'beat':'lost',{name:o.name,about});});}
  function clear(){for(const b of pool){b.left=0;b.el.hidden=true;}if(ring)ring.hidden=true;focus=null;lock=null;P.ouch=0;balls.clear();mesh.count=0;later.length=0;ask=null;P.toss=0;}
  return {step,clear,social,pick,pitch:()=>pitch(),hold,let:let_,unhold(){lock=null;},get held(){return !!lock;},get steady(){return steady();},
    // Where the camera should look while you hold a throw, from the way you go, or null.
    get aim(){const o=lock?.o;if(!o)return null;const [x,,z]=up(o.p), [a,,b]=up(P);return wrap(Math.atan2(x-a,z-b)-way(P)-course().turned(P.s));},answer,on,get asks(){return ask&&P.v<2.5?ASKS:null;}, get asking(){return ask?.o.name||'';}, get pocket(){return pocket;}, get target(){const o=target();return o&&far(o)<FAR?o:null;}, get can(){return on.balls&&mode==='live';}, say, get people(){return people;}, balls:balls.list};
}
