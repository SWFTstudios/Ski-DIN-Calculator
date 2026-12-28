/* The room inside every lodge, as plain numbers: where the walls and the door are, what stands in there, where people sit, cook and queue, and how
   high the floor is. No graphics in here; insideview.js draws it. A room is made from its lodge (village.js), so every mountain has one.
   Measures of a room are metres from the middle of the lodge: z towards the front door, x to the left as you look out of it, y up from the lodge's foot. */
import {FOODS_AT,villageOf} from './village.js';
import {cover} from './powder.js';
import {PULL,PUSH} from './lounge.js';
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);}, wrap=a=>a-Math.round(a/(2*pi))*2*pi;

/* ---------- the shell ---------- */
export const DOOR={half:.65,out:1.03,swing:1.68,open:.85,shut:1.5,stay:3.2}; // metres: half the leaf, half the whole doorway. Then how far it swings, and seconds
export function shell(p){
  const {w,d,floors}=p, big=floors>1, g=big?w*.36:0, out=big?1.5:0; // g and out: the glazed bay round the door
  return {w,d,big,store:!!p.store,g,out,floor:big?.5:.22,X:w/2-.3,Z:d/2-.3,G:g/2-.25,high:big?6.05:3.15,door:d/2+out,top:big?2.82:2.52,deck:p.deck||0,
    fire:p.store?null:big?{x:-w*.3,z:-d*.16,w:2.7,d:2.4,turn:0}:{x:w*.32,z:0,w:1.8,d:1.8,turn:-pi/2}};
}
// Rows of windows on a wall `w` long. villageview.js hangs the same ones outside, so that you look through them from in here.
export function panes(w,floors,big=false,gap=()=>false){
  const n=Math.max(1,Math.floor((w-1.2)/2.7)), out=[];
  for(let f=0;f<floors;f++)for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(w-1)/n, wide=big&&!f;if(!gap(x,f))out.push({x,y:.1+f*3.1+1.75,w:wide?1.9:1.25,h:wide?2:1.5,f,i});}
  return out;
}
export const frontGap=p=>x=>Math.abs(x)<(p.floors>1?p.w*.19+.5:1.7);
// The panes of the bay, floor by floor, without the ones where the door is.
export function bay(p){
  const S=shell(p), P2=S.g-1, n=Math.max(3,Math.round(S.g/2)), out=[];if(!S.big)return out;
  for(let k=0;k<p.floors;k++)for(let i=0;i<n;i++){const x=(i-(n-1)/2)*P2/n;if(k||Math.abs(x)>=1.4)out.push({x,y:k*3.1+1.55,w:P2/n-.16,h:k?2.72:2.5,k,i,n,span:P2});}
  return out;
}

/* ---------- what stands in there ----------
   As in village.js: `size` is [width, depth] of what nobody walks through, `spots` are [x, z, facing, do, more]. */
const ring=(n,r,from=0)=>Array.from({length:n},(_,i)=>{const a=from+2*pi*i/n;return [Math.sin(a)*r,Math.cos(a)*r,a+pi,'stand',{}];});
export const KIT={
  hearth:p=>({size:[p.w,p.d],spots:[-.6,.6].map(x=>[x*(p.w>2?1:.7),p.d/2+.85,pi,'warm',{}])}),
  sofa:p=>({size:[p.n*.68+.5,.95],spots:Array.from({length:p.n},(_,i)=>[(i-(p.n-1)/2)*.68,.1,0,'sit',{h:.42}])}),
  chair:()=>({size:[.95,.95],spots:[[0,.1,0,'sit',{h:.42}]]}),
  table:p=>({size:[p.long,1.75],spots:Array.from({length:p.n},(_,i)=>{const row=p.n/2, x=(i%row-(row-1)/2)*.72;return i<row?[x,.72,pi,'eat',{h:.45}]:[x,-.72,0,'eat',{h:.45}];})}),
  // The kitchen with its counter in front. The queue starts at the till, on the counter's own left.
  kitchen:p=>({size:[p.long,p.deep],spots:[[p.long/2-1.1,p.deep/2-1.02,0,'serve',{}],...(p.long>4?[[-.4,-p.deep/2+1.05,pi,'serve',{}]]:[]),...(p.long>7?[[-2.4,p.deep/2-1.05,.3,'serve',{}]]:[]),
    ...Array.from({length:p.line},(_,i)=>[p.long/2-1.1+.1*Math.sin(i*2),p.deep/2+.7+.86*i,pi,'queue',{n:i}])]}),
  bar:p=>({size:[p.long,1.8],spots:[[.6,.05,0,'serve',{}],...Array.from({length:p.n},(_,i)=>[(i-(p.n-1)/2)*.85,1.28,pi,'sit',{h:.62}])]}),
  shop:p=>({size:[p.long,p.deep],spots:[[.1,p.deep/2-.95,0,'serve',{}],[Math.min(.9,p.long/2-.5),p.deep/2+.75,pi,'stand',{}]]}),
  tall:p=>({size:[.8,.8],spots:ring(3,.95,p.x)}), chat:p=>({spots:ring(p.n,.62+.06*p.n,p.x)}),
  football:()=>({size:[1.5,.85],spots:[[-.38,.86,pi,'stand',{}],[.38,.86,pi,'stand',{}],[0,-.86,0,'stand',{}]]}),
  map:()=>({spots:[[-.55,1.35,pi,'stand',{}],[.5,1.2,pi,'stand',{}]]}),
  bench:()=>({size:[1.8,.42],spots:[[-.45,.02,0,'sit',{h:.45}],[.45,.02,0,'sit',{h:.45}]]}),
  // Yours. The people of the base leave it alone (basefolk.js), and time goes by faster in it (clockui.js).
  bunk:()=>({size:[2.1,1],spots:[[.1,.98,pi,'rest',{}]]}),
  shelf:p=>({size:[p.long,.5],spots:[[0,1.05,pi,'stand',{}]]}),
  // The shop (SECOND CHAIR). `ware` is what you can pick up there: [slot, id, x, height, z], where it hangs in the measures of the piece.
  till:p=>({size:[p.long,p.deep],spots:[[-.3,-.05,0,'serve',{}],[.9,p.deep/2+.75,pi,'stand',{}]],ware:[['phone','',-1.25,1.02,p.deep/2-.3]]}),
  dummy:p=>({size:[.8,.7],spots:p.idle?[[.12,1.15,pi,'stand',{}]]:[],ware:[p.ware]}),
  decks:p=>({size:[p.ids.length*.8+.3,.4],spots:[[-.4,1.15,pi,'stand',{}]],ware:p.ids.map((id,i)=>['gdeck',id,(i-(p.ids.length-1)/2)*.8,1.05,.12])}),
  island:p=>({size:[p.ids.length*.55+.35,1],spots:[[-.7,-1.15,0,'stand',{}],[.8,-1.15,0,'stand',{}]],ware:p.ids.map(([slot,id],i)=>[slot,id,(i-(p.ids.length-1)/2)*.55,1.3,0])}),
  rail:p=>({size:[p.long,.7],spots:[[-p.long/4,1.1,pi,'stand',{}]],ware:[['ktop','',0,1.2,.12]]}),
  mirror:()=>({size:[1,.3]}),
  // The chair the shop is named after: two seats from the old lift. Sal keeps the right one free.
  lift2:()=>({size:[1.5,.8],spots:[[-.33,.08,0,'sit',{h:.45}]]})
};
/* What stands where in the shop. The ids are of lodge.js. */
export const RACKS={gtop:['glacier','leopard','dawn','aurora','gold'],head:[['geyes','berry'],['geyes','deepice'],['geyes','goldlens'],['ghat','sunset'],['ghat','goldlid']],cool:[['geyes','mirrorvisor'],['ghat','moto'],['geyes','superstar'],['geyes','sweetheart']],odd:[['geyes','boom'],['ghat','paperbag'],['geyes','slats'],['geyes','matinee']],gdeck:['ridge','swell','tiger']};
function stock(S){
  const out=[], put=(kind,x,z,turn=0,o={})=>out.push({kind,x,z,turn,...o}), {X,Z}=S;
  put('till',1.9,-Z+1.25,0,{long:3.8,deep:2.5});put('decks',-2.9,-Z+.22,0,{ids:RACKS.gdeck});
  RACKS.gtop.forEach((id,i)=>put('dummy',X-.55,-Z+1.15+i*1.72,-pi/2,{ware:['gtop',id,0,1.25,0],idle:i%2}));
  put('island',-.2,-.35,0,{ids:RACKS.head});put('island',-2.05,1.95,0,{ids:RACKS.cool});put('island',2.25,1.95,0,{ids:RACKS.odd});put('rail',-X+.45,-.9,pi/2,{long:3.4});put('mirror',-X+.2,2.1,pi/2);put('lift2',-3.3,Z-.75,pi);put('chat',3.6,-.1,0,{n:2});
  return out;
}
function furnish(p,S,food,store){
  if(S.store)return stock(S);
  const out=[], put=(kind,x,z,turn=0,o={})=>out.push({kind,x,z,turn,...o}), F=S.fire;put('hearth',F.x,F.z,F.turn,{w:F.w,d:F.d});
  if(!S.big){
    put('sofa',1.15,0,pi/2,{n:2,by:0});put('kitchen',-S.X+1.95,-S.Z+.95,0,{long:3.6,deep:1.9,line:2,food:food[0]});put('table',-3.5,1.55,0,{long:1.9,n:4});store?put('shelf',S.X-.3,S.Z-1.2,-pi/2,{long:1.7}):put('shop',S.X-.8,S.Z-.85,-pi/2,{long:1.7,deep:1.6});
    store?put('bunk',S.X-1.15,-S.Z+.6):put('bunk',S.X-1.15,S.Z-.6,pi);put('chat',-.2,-2.6,0,{n:2});return out;
  }
  const {X,Z}=S, town=p.w>30, mid=p.w>22;
  put('sofa',F.x,2.1,pi,{n:3,by:0});put('chair',F.x-1.95,.75,pi/2,{by:0});put('chair',F.x+1.95,.75,-pi/2,{by:0});
  const long=mid?8:5.4;put('kitchen',X-long/2-.1,-Z+1.4,0,{long,deep:2.8,line:4,food:food[0]});
  if(mid)put('bar',F.x,-Z+.9,0,{long:5,n:4});else put('chat',F.x,-Z+1.35,0,{n:3});
  store?put('shelf',X-.3,Z-2.1,-pi/2,{long:3.4}):put('shop',X-1.2,Z-2.1,-pi/2,{long:4.1,deep:2.4});
  for(const [i,x] of (town?[3.6,7.3,11]:mid?[3.7,7.7]:[3.9]).entries())for(const z of [.7,4.5])put('table',x,z,pi/2,{long:2.1,n:i%2?4:6});
  put('map',-.2,-Z,0);put('chat',-.6,-2,0,{n:3});put('bench',-(S.g/2+1.35),Z-.3,pi);
  put('bunk',-X+1.2,Z-.65,pi);
  put('tall',-p.w*.17,3.75,0);if(mid)put('football',-p.w*.31,4.6,0);if(town){put('tall',-X+1.6,2.7,0);put('chat',-X+2,-.6,0,{n:2});}
  return out;
}

/* ---------- one room ---------- */
// How high the foot of a lodge stands: level with its deck, or a little more where the hill would come up through the floor. `ground(s,x)` is the snow.
export function footOf(p,ground,X=(s,x)=>x){
  const c=Math.cos(p.way), n=Math.sin(p.way), S=shell(p), at=(x,z)=>{const s=p.s+z*c-x*n;return ground(s,X(p.x+z*n+x*c,s));}, y=at(0,p.d/2+(p.deck||0)/2);let top=-1e9;
  for(let z=-S.Z;z<=S.door;z+=1)for(let x=-S.X;x<=S.X;x+=1.5)top=Math.max(top,at(x,z));
  return Math.max(y,top+.07-S.floor);
}

const known=new WeakMap();
/* Every room of this mountain. Places on the hill are given as `s` and `x`, metres along and across, like everywhere else; a lodge itself is straight even
   where the trail bends, so `into` and `outof` go by way of the world. */
export function roomsOf(course){
  course=course.whole||course;if(known.has(course))return known.get(course);const v=villageOf(course), list=[];
  for(const b of v?.bases||[])for(const [i,p] of b.pieces.entries()){
    if(p.kind!=='lodge')continue;const S=shell(p), c=Math.cos(p.way), n=Math.sin(p.way), name=p.store?b.name+' SHOP':b.name, wares=[], home=course.centre(p.s)+p.x, turned=s=>course.turned?.(s)||0;
    const into=(s,x)=>{const a=s-p.s, e=course.centre(s)+x-home;return [e*c-a*n,a*c+e*n];}, outof=(x,z)=>{const s=p.s+z*c-x*n;return [s,home+z*n+x*c-course.centre(s)];};
    const pieces=furnish(p,S,b.pieces.filter(q=>q.food).map(q=>q.food).concat(FOODS_AT[0]),b.pieces.some(q=>q.store)), spots=[], walls=[], wall=(x,z,w,d,way=0,solid=false)=>walls.push({s:z,x,way,w,d,solid});
    pieces.forEach((q,k)=>{
      const kit=KIT[q.kind](q), a=Math.cos(q.turn), e=Math.sin(q.turn), near=q.by===0||q.kind==='hearth'?` fire ${0}`:` ${q.kind} ${k}`;
      if(kit.size)wall(q.x,q.z,kit.size[0],kit.size[1],q.turn);
      for(const [x,z,face,what,more] of kit.spots||[]){const lx=q.x+x*a+z*e, lz=q.z+z*a-x*e, [s,X]=outof(lx,lz);spots.push({s,x:X,way:p.way+q.turn+face-turned(s),do:what,group:name+' room'+near,at:[lx,lz],...more});}
      for(const [slot,id,x,y,z] of kit.ware||[])wares.push({slot,id,piece:k,at:[q.x+x*a+z*e,S.floor+y,q.z+z*a-x*e],way:q.turn});
    });
    // The way out, and the walls all round it.
    const door=(z,way,k)=>{const [s,x]=outof(k,z);return {s,x,way:p.way+way-turned(s),do:'door',group:name+' room door',at:[k,z]};};spots.push(door(S.door-1.3,0,0));
    const {X,Z}=S, T=3;for(const k of [-1,1])wall(k*(X+T/2),0,T,2*Z+2*T);wall(0,-Z-T/2,2*X,T);
    if(S.big)for(const k of [-1,1]){wall(k*(S.G+(X-S.G+T)/2),Z+T/2,X-S.G+T,T);wall(k*(.8+S.G/2),S.door+T/2-.15,S.G,T);}else for(const k of [-1,1])wall(k*(.8+X/2),Z+T/2,X,T);
    list.push({p,b,S,i,name,store:!!p.store,wares,pieces,walls,spots,into,outof,home,turned,foot:NaN,ground:(s,x)=>course.height(s,x)+cover(course.snow(s,x),s,x),open:0,want:0,till:0,view:null,
      get y(){return Number.isFinite(this.foot)?this.foot:this.foot=footOf(p,this.ground,(X,s)=>X+course.centre(p.s)-course.centre(s));},
      // For basefolk.js. The walls are straight, so its ways round them are worked out in the room's own measures.
      base:{name,beat:b.beat,pieces,spots,walls,bend:{in:into2(into),out:([z,x])=>outof(x,z)}}});
  }
  known.set(course,list);return list;
}
const into2=into=>(s,x)=>{const [a,b]=into(s,x);return [b,a];};
export const within=(r,x,z,m=0)=>Math.abs(x)<r.S.X-m&&Math.abs(z)<r.S.Z+(z>0&&!r.S.big?.3:0)-m||r.S.big&&z>0&&z<r.S.door-m&&Math.abs(x)<r.S.G-m;
/* The floor, the deck in front of it and the steps up, as height, or null where there is none of it. */
export function deckAt(course,s,x){
  for(const r of roomsOf(course)){const p=r.p;if(Math.abs(s-p.s)>30||Math.abs(x-p.x)>40)continue;const [a,z]=r.into(s,x), S=r.S, b=Math.abs(a);
    if(within(r,a,z,-.3)||b<S.out*.9&&Math.abs(z-S.door)<.4)return r.y+S.floor;
    const front=p.d/2+S.deck;if(z>p.d/2-.1&&z<=front&&b<(p.w-1)/2)return r.y+S.floor;
    if(b<2.5)for(let k=0;k<3;k++)if(z>front&&z<=front+.4+k*.36)return r.y+S.floor-.03-k*.16;}
  return null;
}
// The room these feet stand in, or null.
export const roomAt=(course,s,x)=>roomsOf(course).find(r=>Math.abs(s-r.p.s)<30&&within(r,...r.into(s,x),-.15))||null;
export function nearRoom(course,s,x,far=1e9){let best=null;for(const r of roomsOf(course)){const [a,z]=r.into(s,x), d=Math.hypot(a,z-r.S.door);if(d<far){far=d;best=r;}}return best;}

/* ---------- the door ----------
   You open it by hand: a button at the door, or by walking up against it. From outside you pull it, from inside you push it, and it falls shut by itself.
   The leaf hangs on the side of +x and opens outwards. */
const HANDLE=-.5, OUT=[-.72,.62], IN=[-.3,-.52], REACH=2.2;
export function makeDoor({P,haul,course}){
  let act=null, side=1, lean=0, clock=0, room=null, was=null;
  const spotOf=(r,out)=>[out?OUT[0]:IN[0],r.S.door+(out?OUT[1]:IN[1])];
  const start=(r,out)=>{if(!act&&!(P.gestT>0)&&!P.act&&!(P.fly>0))act={r,out,t:0,from:[P.s,P.x]};};
  return {
    get room(){return room;}, get busy(){return !!act;}, stop(){act=null;},
    // What the button says, for hangout.js.
    offers(){
      if(!room||act||room.want||!room.view?.seen)return [];const [x,z]=room.into(P.s,P.x), out=z>room.S.door, d=Math.hypot(x+.4,z-room.S.door);
      return d<REACH&&(out||within(room,x,z,-.4))?[{label:out?'Pull the door open':'Push the door open',run:()=>start(room,out)}]:[];
    },
    /* Every frame. `me`: you are on foot and free to act. `others`: [s, x] of everyone else who may come through. */
    step(dt,{me=true,others=[]}={}){
      clock+=dt;const r=nearRoom(course(),P.s,P.x,60);if(r!==room){room=r;act=null;}if(!r||!(dt>0))return;const S=r.S, [x,z]=r.into(P.s,P.x);
      const by=(x,z)=>Math.abs(x)<1.1&&z-S.door<1.5&&z-S.door>-1.4, live=!!r.view?.seen;
      if(act&&(!me||act.r!==r))act=null;
      if(act){
        if(P.haul||P.fix){if(P.haul&&!P.fix)haul(P);} // skis and boards stay outside
        else{
          const [tx,tz]=spotOf(r,act.out), [s,q]=r.outof(tx,tz), ds=s-P.s, dq=q-P.x, d=Math.hypot(ds,dq), way=r.p.way+(act.out?pi:0)-r.turned(P.s);act.t+=dt;
          if(!act.going){const go=Math.min(d,1.7*dt);if(d>1e-6){P.s+=ds/d*go;P.x+=dq/d*go;}P.v=d>.05?1.2:0;P.stride+=d>.05?dt*5:0;
            const aim=d>.4?Math.atan2(dq,ds):way, off=wrap(aim-(P.base||0)-P.turn);P.turn+=off*(1-Math.exp(-9*dt));if(d<.04&&Math.abs(off)<.15||act.t>2.5){act.going=true;P.gest=act.out?PULL:PUSH;P.gestT=1e-3;act.t=0;}}
          else{P.v=0;P.turn+=wrap(way-(P.base||0)-P.turn)*(1-Math.exp(-9*dt));if(act.t>.3){r.want=1;r.till=clock+DOOR.stay;}if(act.t>.75)act=null;}
          P.yaw=P.turn;P.y=r.y+S.floor;
        }
      }else if(me&&live&&!r.want&&by(x,z)&&Math.abs(x)<.9&&!P.haul){ // walking up against it opens it too
        const c=Math.cos(P.turn+(P.base||0)+r.turned(P.s)-r.p.way), into=z>S.door?-c:c, push=Math.hypot(P.move||0,P.gas||0);
        lean=push>.5&&into>.6&&Math.abs(z-S.door)<.75?lean+dt:0;if(lean>.12){lean=0;start(r,z>S.door);}
      }else lean=0;
      // Everyone else has a hand free, and nobody gets it in the face.
      for(const [s,x] of others){const [a,b]=r.into(s,x);if(by(a,b)){r.want=1;r.till=Math.max(r.till,clock+.5);}}
      if(r.want&&(by(x,z)&&(Math.abs(x)<.8||z>S.door)||!me&&by(x,z)))r.till=Math.max(r.till,clock+.45);if(!me&&by(x,z)&&Math.abs(x)<.75)r.want=1;
      if(r.want&&clock>r.till)r.want=0;
      r.open=clamp(r.open+(r.want?dt/DOOR.open:-dt/DOOR.shut),0,1);
    },
    // How far it is open as an angle. It starts and stops softly, and has a closer that slows the last bit.
    angle:r=>DOOR.swing*(r.want?ease(r.open):r.open*r.open*(1.6-.6*r.open)),
    /* Keeps you out of the walls round the doorway. Gives the place you may stand, or null away from it. */
    hold(s,x){
      const r=room;if(!r||act)return act?[s,x]:null;const S=r.S;let [a,z]=r.into(s,x);const d=z-S.door;if(Math.abs(a)>.95||Math.abs(d)>.62){side=d>0?1:-1;was=null;return null;}
      if(was===null)was=d>0?1:-1;const lim=.27+Math.max(0,Math.abs(d)-.25)*1.1;a=clamp(a,-lim,lim);
      if(r.open<.6||!r.view?.seen)z=S.door+was*Math.max(was*d,.44);else if(Math.abs(d)>.3)was=d>0?1:-1;
      return r.outof(a,z);
    }
  };
}
/* Keeps the camera in the room with you: as far along the line from your head to where it wants to be as it can see. Everything in metres of the world. */
export function clip(r,head,eye,out=eye){
  const S=r.S, c=Math.cos(r.p.way), n=Math.sin(r.p.way), to=([X,Y,s])=>{const a=s-r.p.s, e=X-r.home;return [e*c-a*n,Y-r.y,a*c+e*n];}, a=to(head), b=to(eye), roof=S.high-.25;
  const fine=([x,y,z])=>y>S.floor+.12&&(within(r,x,z,.22)&&y<roof||Math.abs(x)<.56&&y<S.top-.1&&z>S.Z-.3&&z<S.door+.3||z>=S.door+.25); // it sees in through the glass of the door too
  let k=0;const N=40;for(let i=1;i<=N;i++){const u=i/N;if(!fine(a.map((v,j)=>v+(b[j]-v)*u)))break;k=u;}
  // With your back near a wall there is no room behind you, so the camera goes up and looks down over your shoulder instead of into your face.
  const flat=Math.hypot(b[0]-a[0],b[2]-a[2])*k, rise=(b[1]-a[1])*k, near=Math.min(1.9,Math.hypot(...b.map((v,j)=>v-a[j]))), lift=Math.max(rise,Math.min(roof-.05-a[1],Math.sqrt(Math.max(0,near*near-flat*flat))));
  for(let i=0;i<3;i++)out[i]=head[i]+(i===1?lift:(eye[i]-head[i])*k);return k;
}
