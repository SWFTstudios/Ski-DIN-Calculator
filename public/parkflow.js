/* The score sheet of a park: how well it flows, how technical and hard it is, how fast and how far down. Flow is whether one feature leads to the next at
   the speed you really carry, from the top to the bottom. For any course: a park somebody built, a real one or Foundry Hill. No graphics in here.
   Every feature is a stop on the way. From where one lets you go we look at what you can reach: hop to a rail beside you, jump the gap to the next one, or
   ride over the snow with time to set up. The best way down through all of those is the park's line. The distances and times were measured by riding rails in
   the game's own physics (docs/park-flow.md), the weights are our own choice. */
import {speeds,testJump} from './parkfit.js';
import {paceFor} from './freeride.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), rise=(x,a,b)=>clamp((x-a)/(b-a),0,1), mean=(a,or=0)=>a.length?a.reduce((t,x)=>t+x,0)/a.length:or;
export const RUSHED=.45, READY=.8, LINK=4, LOST=9; // seconds between two features: too little, enough, as long as it feels like one line, and too long
const PARTS={line:['Leads to the next',.35],speed:['Keeps your speed',.25],setup:['Time to set up',.15],choice:['Choice of lines',.15],mix:['Variety',.1]};
/* What the course has to ride: {f, name, kind, a, b, x, y, v} with `a` and `b` where it starts and lets you go in metres down the course, `x` and `y`
   how far across it is there, `free` how fast you would arrive, and `v` how fast you are once you have slowed down for it, as riders do for a rail. */
export function stops(course,speed=speeds(course)){
  const out=[];
  for(const f of course.features){
    const c=f.c??1, n=f.n||0, at=d=>[f.s+d*c-(f.kind==='rail'?(f.side?.(d)||0)*n:0),f.x+d*n+(f.kind==='rail'?(f.side?.(d)||0)*c:0)];
    let d=0, e=f.end, kind=f.kind, m=null;
    if(kind==='rail'){d=f.on;e=f.off;kind=f.jam?'jam':f.solid||f.box?'ledge':f.tube?'tube':'rail';}
    else if(kind==='jump'||kind==='knuckle'){d=0;e=f.knuckle+f.land*.45;}
    else if(kind==='stairs')d=f.edge;
    else if(kind==='wall'){m=[f.put(f.long*.2,0),f.put(f.long*.8,0)];}
    else if(!['pipe','spine','mound','roller','banks'].includes(kind))continue;
    const [a,x]=m?m[0]:at(d), [b,y]=m?m[1]:at(e);if(!(b>a)||a>course.finish)continue;
    out.push({f,name:f.name||kind,kind,a,b,x,y,v:speed(a),free:speed(a),run:kind==='rail'&&f.ramp&&!f.bare?f.ramp:0,wide:(f.kind==='rail'?f.w:f.width)||0});
  }
  /* The speed you really carry. The hill alone would give more: a rail lets you go slowly, and the next piece gets what you pick up from there. So from the
     top down, everything takes its speed from the pieces just above it. */
  out.sort((p,q)=>p.a-q.a);
  const on=(v,a,b,rub)=>{let w=v*v;for(let s=a;s<b;s+=2){const d=Math.min(2,b-s);w=Math.max(4,w+2*(9.81*(course.base(s)-course.base(s+d))-rub*9.81*d-.00357*w*d));}return Math.sqrt(w);};
  out.forEach((p,i)=>{
    const from=[];for(let j=i-1;j>=0&&from.length<4&&p.a-out[j].b<90;j--){const q=out[j];if(q.b<=p.a&&Math.abs(q.y-p.x)<2+(p.a-q.b)*.35)from.push(on(q.out,q.b,p.a,.045));}
    p.free=Math.min(p.free,from.length?mean(from):Infinity);p.v=p.free;
    if(p.f.kind==='rail'&&!p.f.bonk&&!p.f.giant)p.v=Math.min(p.free,Math.max(paceFor(p.f),p.f.gap?9:0));
    p.out=on(p.v,p.a,p.b,p.f.kind==='rail'?.03:.05)*(p.f.kind==='rail'?.93:1); // landing off steel costs a little
  });
  return out;
}
// How good it is to go from p to q: {q, how, t, good}, good from 0 to 1, or null when you can't.
// Thin steel with no snow up to it: a rider without help gets on it in about seven tries out of ten, so it never links perfectly.
const exact=q=>q.f.bare&&!q.f.lead&&q.wide<.3?.85:1;
function link(p,q){
  const railed=p.f.kind==='rail'&&q.f.kind==='rail', across=Math.abs(q.x-p.y), gap=q.a-p.b, tall=o=>o.f.h||0;
  if(railed&&q!==p){
    // Beside you: hop across anywhere they lie next to each other.
    const side=Math.abs(q.x-p.x), both=Math.min(p.b,q.b)-Math.max(p.a,q.a);
    if(side>=.9&&side<=3.4&&q.b>p.b-1&&q.a>p.a+.4&&both>.5&&Math.abs(tall(p)-tall(q))<.45)return {q,how:'swap',t:0,good:exact(q)*(side<1.2?.8:side<=2.4?1:1-.4*(side-2.4))};
    if(gap>=1&&gap<=3.6&&across<.5&&!q.run)return {q,how:'gap',t:gap/q.v,good:exact(q)*(gap<1.5||gap>3?.75:1)};
    if(gap>=.4&&gap<=3.6&&across>=.5&&across<=3&&!q.run)return {q,how:'swap',t:gap/q.v,good:.95*exact(q)};
  }
  const far=gap-q.run;if(gap<=0||across>gap*.55+q.wide/2)return null;
  const t=far/((p.out+q.free)/2)-Math.max(0,across-q.wide/2-1)*.1;if(t<RUSHED*.5||t>LOST)return null;
  return {q,how:'snow',t,good:exact(q)*(t<READY?.25+.75*rise(t,RUSHED*.5,READY):t<=LINK?1:1-.8*rise(t,LINK,LOST))};
}
export function flow(course){
  const speed=speeds(course), all=stops(course,speed), empty={score:0,parts:Object.values(PARTS).map(([name])=>({name,score:0})),tips:['There is nothing to ride yet.'],where:[null],line:[],...rest([],course,speed)};
  if(!all.length)return empty;
  const steel=all.filter(p=>p.f.kind==='rail'), blocked=(p,q)=>{const g=q.a-p.b, inside=course.city?.inside; // a wall between them, in a course with rooms
    if(inside&&g>1)for(let k=.05;k<1;k+=.05){const s=p.b+g*k, x=p.y+(q.x-p.y)*k;if(inside(s,x,course.height(s,x)+.9))return true;}
    if(g<5)return false;return steel.some(o=>o!==p&&o!==q&&o.a<q.a-.5&&o.b>p.b+.5&&[.2,.35,.5,.65,.8].some(k=>{const s=p.b+g*k;return s>o.a&&s<o.b&&Math.abs(p.y+(q.x-p.y)*k-o.x-(o.y-o.x)*(s-o.a)/(o.b-o.a))<o.wide/2+.35;}));};
  for(const p of all)p.next=[];
  for(const p of all)for(const q of all){if(q.a<=p.a)continue;if(q.a>p.b+LOST*Math.max(p.v,q.v)+q.run)break;const l=link(p,q);if(l&&!(l.how==='snow'&&blocked(p,q)))p.next.push(l);}
  /* The best way down. Worked out from the bottom: what you get out of a feature is the time you spend on it, and out of a link how good it is. */
  const fresh=(p,q)=>p.kind===q.kind&&p.name===q.name?.9:1;let best=null;
  for(const p of [...all].reverse()){
    p.worth=(p.b-p.a)/p.v+.6;p.then=null;const own=p.worth;let top=0;
    for(const l of p.next){const w=l.good*fresh(p,l.q)*(l.q.worth+Math.min(l.t,LINK));if(l.good>=.25&&w>top){top=w;p.then=l;}}
    p.worth=own+top;if(!best||p.worth>best.worth)best=p;
  }
  const line=[];for(let p=best,l=null;p;l=p.then,p=l?.q)line.push({...p,by:l});
  // Seconds in the park, from where the first piece could be to the finish, and how many of those are part of the line.
  const start=Math.min(all[0].a,60), last=Math.max(...all.map(p=>p.b)), stop=Math.min(course.finish,Math.max(last,course.finish-40)), time=(a,b)=>{let t=0;for(let s=a;s<b;s+=2)t+=Math.min(2,b-s)/speed(s);return t;};
  let on=0;line.forEach((p,i)=>{on+=time(p.a,p.b);if(p.by){const b=line[i-1].b;if(p.a>b)on+=time(b,p.a)*(p.by.t<=LINK?1:p.by.good);}});
  const tips=[], tip=(gain,say,p)=>tips.push({gain,say,at:p?{s:(p.a+p.b)/2,x:p.x,f:p.f}:null}), where=p=>`${Math.round(p.a)} m down`;
  const inside=all.filter(p=>p.b<stop-LINK*p.v);  // the last ones lead to the finish
  // Speed: enough of it to get on and across, and none of it thrown away. Jumps are test-ridden.
  const pace=all.map(p=>{
    if(p.kind==='jump'&&p.f.land>5){const k=p.v/speed(p.f.s), says=testJump(course,p.f,false,s=>speed(s)*k).says;if(says!=='good')tip(.5,`${p.name}, ${where(p)}: ${says==='short'?`you arrive too slowly to clear it${k<.92?', because the pieces above take your speed':''}`:says==='long'?'you arrive too fast and fly past the landing':'the landing is hard'}.`,p);return says==='good'?1:.1;}
    if(p.f.kind!=='rail')return rise(p.v,2.5,5);
    const slow=rise(p.v,2.5,4.8), hard=1-.7*rise(p.free/p.v,1.35,2.4), k=slow*hard;if(k<.65&&(p.a>40||slow>=hard))tip(.3*(1-k),slow<hard?`${p.name}, ${where(p)}: people get here too slowly.`:`${p.name}, ${where(p)}: you have to brake hard for it. A longer one, or one higher up the hill, lets you keep your speed.`,p);return k;});
  const lead=inside.map(p=>({p,l:p.next.reduce((a,b)=>b.good>(a?.good||0)?b:a,null)}));
  for(const {p,l} of lead){
    if(!l){const q=all.filter(q=>q.a>p.b).sort((a,b)=>a.a-b.a+Math.abs(a.x-p.y)-Math.abs(b.x-p.y))[0];tip(.6,`After ${lower(p.name)}, ${where(p)}, there is nothing you can reach${q&&q.a-p.b<25?' in time':''}. Put something 12 to 20 m further on, in line with where it lets you go.`,p);}
    else if(l.how==='snow'&&l.t<RUSHED)tip(.35,`${p.name} to ${lower(l.q.name)}, ${where(l.q)}: only ${l.t.toFixed(1)} s to set up. Move them apart, or close enough to hop across.`,l.q);
    else if(l.t>LINK+1.5)tip(.4*(1-l.good),`${Math.round(l.q.a-p.b)} m of nothing after ${lower(p.name)}, ${where(p)}. Your line breaks there.`,p);
  }
  // What stands straight ahead where you are let go: you come at it whether you chose it or not.
  const straight=p=>{const q=all.find(q=>q.a>p.b-.2&&Math.abs(q.x-p.y)<q.wide/2+.5);if(!q)return 1;const l=p.next.find(l=>l.q===q);return l?l.good:q.a-p.b>LINK*p.v?1:0;};
  const kinds=new Set(line.map(p=>p.name.replace(/[ .\d]+$/,'').replace(/ (left|right|low|high|rail)$/,''))), whole=on/Math.max(1,time(start,stop));
  // A hop from steel to steel goes wrong now and then, however well it is set: about one in four for our test rider. So a line of only hops never gets full marks.
  const sure=mean(line.slice(1).map(p=>p.by.good*(p.by.how==='snow'?1:.75)),1);
  const got={speed:mean(pace),setup:mean(lead.map(({p,l})=>(l?.good||0)*(.5+.5*straight(p))),all.length>1?1:0),line:clamp(whole,0,1)*(.6+.4*sure),
    choice:mean(lead.map(({p})=>clamp(new Set(p.next.filter(l=>l.good>=.5).map(l=>Math.round(l.q.x))).size/3,0,1))),mix:clamp((kinds.size-1)/Math.min(6,Math.max(3,line.length*.6)),0,1)};
  if(got.choice<.5&&all.length>3)tip(.25,'There is mostly one way down. Put pieces side by side, 1.2 to 2.4 m apart, so riders can choose or swap.');
  if(got.mix<.5&&all.length>3)tip(.2,'The best line keeps doing the same thing. Mix rails, ledges, jumps and walls.');
  if(whole<.6){const b=line.at(-1);tip(.55,b.b<stop-30?`The best line ends ${Math.round(b.b)} m down, with ${Math.round(stop-b.b)} m still to go.`:`The best line starts only ${Math.round(line[0].a)} m down.`,b);}
  // Each kind of advice once, about the piece that needs it most.
  const seen=new Set(), told=tips.sort((a,b)=>b.gain-a.gain).filter(t=>{const k=t.say.replace(/^.*? down: /,'').replace(/\d+(\.\d+)?/g,'');if(seen.has(k))return false;seen.add(k);return true;}).slice(0,4);
  // However good the pieces are, a park where you keep having to stop is no line: the weakest part pulls the rest down a little.
  const keys=Object.keys(PARTS), sum=keys.reduce((t,k)=>t+PARTS[k][1]*got[k],0), score=Math.round(100*sum*(.55+.45*Math.min(1,got.line/.7)));
  return {score,parts:keys.map(k=>({name:PARTS[k][0],score:Math.round(100*got[k])})),tips:told.map(t=>t.say),where:told.map(t=>t.at),line:line.map(p=>({v:p.v,f:p.f,name:p.name,s:p.a,x:p.x,to:p.b,y:p.y,how:p.by?.how||'start'})),...rest(line,course,speed)};
}
/* What else riders ask about a park, all of it about its best line: how technical it is, how hard, how fast and how far down.
   Technical is having to be exact: one thing right after another, hops from rail to rail, changes of side, thin steel and no ramp to help you on.
   Hard is what happens to you: time in the air, height, kinks and length of steel. One big piece makes a hard park, so the hardest counts most. */
export const LEVELS=[[25,'Easy'],[50,'Medium'],[75,'Hard'],[101,'Expert']];
function rest(line,course,speed){
  const thin=p=>p.f.kind==='rail'?1-rise(p.wide,.08,.9):0, bends=f=>Math.max(0,((f.path?.length||f.parts?.length||1)-1)), rails=line.filter(p=>p.f.kind==='rail');
  const busy=line.slice(1).map(p=>p.by.how==='snow'?1-rise(p.by.t,.4,4):1), hops=line.slice(1).map(p=>p.by.how==='snow'?0:1);
  const sides=line.slice(1).map((p,i)=>Math.min(1,Math.abs(p.x-line[i].y)/1.5));
  const technical=line.length?Math.round(100*(line.length<2?.3:1)*Math.min(1,1.15*(.35*mean(busy)+.2*mean(hops)+.15*mean(sides)+.15*mean(line.map(thin))+.15*mean(line.map(p=>p.f.kind==='rail'&&p.f.bare?1:0))))):0;
  const hard=line.map(p=>{const f=p.f;
    if(f.kind==='rail')return Math.min(1,.12+.3*rise(f.h||0,.35,1.6)+.25*thin(p)+.2*Math.min(1,bends(f)/3)+.13*rise(p.b-p.a,5,16)+(f.gap?.2:0));
    if(f.kind==='jump'||f.kind==='knuckle')return Math.min(1,.08+.92*rise(f.knuckle-(f.lip??0),1,24)); // metres you have to clear
    return {wall:.55,pipe:.6,spine:.4,stairs:.45}[f.kind]||.15;}).sort((a,b)=>b-a);
  const difficulty=line.length?Math.round(Math.min(100,100*(.45*mean(hard.slice(0,2))+.3*mean(hard)+.35*technical/100))):0;
  // The fastest you are anywhere on it when you ride it without a stop, and what the hill alone would give.
  const top=Math.max(0,...line.map(p=>Math.max(p.free,p.v,p.out)));
  return {technical,difficulty,level:LEVELS.find(([n])=>difficulty<n)[1],top,drop:Math.max(0,course.base(0)-course.base(course.finish)),air:Math.max(0,...line.map(p=>p.f.h||0)),rails:rails.length};
}
const lower=n=>n[0].toLowerCase()+n.slice(1);
