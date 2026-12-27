/* Foundry Hill: a made-up city district for street skiing and snowboarding. Only numbers in here: the streets, stairs, walls and what stands on them.
   cityview.js draws it. The place is ours, no real city, building or logo.
   The stairs are the easy, broad kind in front of public buildings: steps 15.2 cm (6 in) high and 35.6 cm (14 in) deep, about 23 degrees. The usual
   building rule allows up to 17.8 cm (7 in) high and asks for at least 27.9 cm (11 in) deep, but on those a rider at street speed only flies past the rail.
   Handrails stand 86 to 92 cm (34 to 36 in) over the edge of the steps and start level, on the ground above. The streets between fall 4 to 5 degrees,
   which brings a rider who just stands there to each spot at 6.5 to 8.5 m/s, 15 to 19 mph. Nothing in here changes how fast you go. */
export const RISE=.152, TREAD=.356, HALF=13, STEEP=Math.atan(RISE/TREAD)*180/Math.PI;
const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const RUNUP=32, WAY=-8, SLANT=11; // metres of clear street above a spot, where the way round the stairs begins, and how steep that is
const STEEL='#59636f', PAINT='#26303a', GRANITE='#9b9a96';

function lay(){
  const line=[[-60,60*Math.tan(4*rad)],[0,0]], stairs=[], ways=[], lips=[], features=[], spots=[], crossings=[], blocks=[];let s=0, y=0;
  const road=(m,deg)=>{s+=m;y-=m*Math.tan(deg*rad);line.push([s,y]);};
  // Height of the ground so far, for steel that is put up over it.
  const at=p=>{let i=1;while(i<line.length-1&&p>line[i][0])i++;const [a,b]=[line[i-1],line[i]];return a[1]+(b[1]-a[1])*(p-a[0])/(b[0]-a[0]);};
  const rail=(name,from,x,pts,more={})=>features.push({kind:'rail',name,s:from-.6,x,bare:true,street:true,w:.07,colour:STEEL,level:pts,...more});
  const lip=(to,x,h=.5)=>lips.push({to,x,h,run:3.6,w:1.1});
  const spot=(name,sub,to,x)=>spots.push({name,sub,s:Math.max(4,to-RUNUP),x,to});
  /* A set of stairs. `flights` lists how many steps in each, with `flat` metres of landing between. `on` lists the rails and ledges down it:
     [name, x, how high, ledge]. Every one follows the edge of the steps, level over the landings, and ends level just past the last step. */
  function steps(name,sub,flights,flat,on){
    const top=s, high=y, mine=[], bend=[[top,high]];
    flights.forEach((n,i)=>{if(i){s+=flat;line.push([s,y]);bend.push([s,y]);}mine.push({s,y,n});s+=n*TREAD;y-=n*RISE;line.push([s,y]);bend.push([s,y]);});
    stairs.push({name,top,end:s,high,low:y,flights:mine,from:WAY,to:HALF});
    ways.push({s:top,y:high,from:-HALF,to:WAY});
    for(const [title,x,h,ledge] of on){
      const a=top-(ledge?3:2.6), over=ledge?.9:.45;
      const pts=[[0,h],...bend.map(([p,q])=>[p-a,q-high+h]),[s-a+over,y-high+h]];
      rail(title,a,x,pts,ledge?{w:.55,box:true,solid:true,ledge:true,h,colour:GRANITE}:{colour:PAINT,h});
      if(!ledge)lip(a-.95,x);
    }
    spot(name,sub,top,on[0][1]);
    line.push([s+=9,y]); // level ground to land on
  }
  const flatLedge=(name,from,x,long,h,more)=>features.push({kind:'rail',name,s:from-.6,x,colour:GRANITE,parts:[['down',long]],w:.6,box:true,solid:true,bare:true,ledge:true,h,...more});

  road(26,9);road(8,4);
  line.push([s+=5,y]);
  steps('Corner Five','5 stairs',[5],0,[['Corner handrail',-3,.86],['Corner ledge',3,.36,true]]);
  road(24,5);crossings.push(s+7);road(14,3.4);road(10,4.5);
  { const a=s+6;spot('Bank Plaza','Ledges and a flat bar',a,0);
    flatLedge('Long granite ledge',a,5,13,.46);flatLedge('Bench ledge',a+2,-5,7,.4);
    features.push({kind:'rail',name:'Flat bar',s:a+3-.6,x:0,colour:'#c4472d',parts:[['down',7]],w:.08,bare:true,street:true,h:.4});
    road(34,3.2); }
  road(30,5);line.push([s+=5,y]);
  steps('Library Ten','10 stairs',[10],0,[['Library handrail',-3,.88],['Library ledge',3,.36,true]]);
  road(20,4.6);crossings.push(s+7);road(14,3.4);road(24,2.9);line.push([s+=5,y]);
  steps('The Sixteen','8 stairs, landing, 8 stairs',[8,8],4.5,[['Down-flat-down',-3,.9],['Double ledge',3,.36,true]]);
  road(40,4.6);
  { // Loading dock: a flat deck, a wall 1.2 m high, and a pile of snow pushed up against it to land on.
    line.push([s+=8,y]);const edge=s, high=y;spot('Loading Dock','Drop, or the rail off the edge',edge-3,-3);
    s+=.25;y-=1.2;line.push([s,y]);ways.push({s:edge,y:high,from:-HALF,to:WAY});blocks.push({s:edge,y:high,low:y,from:WAY,to:HALF});road(11,9);
    const a=edge-3, drop=m=>-Math.tan(9*rad)*m;
    rail('Dock rail',a,-3,[[0,.6],[4,.6],[9,.6+drop(5)]],{colour:'#d8a21b',h:.6,w:.08});lip(a-.9,-3,.35); }
  line.push([s+=6,y]);road(30,4.6);
  { const a=s+3;spot('Garage Ramp','A long ledge and a long rail',a,4); // down the ramp of a car park
    flatLedge('Garage ledge',a,4,16,.48);features.push({kind:'rail',name:'Garage rail',s:a+1-.6,x:-3,colour:'#d8a21b',parts:[['down',14]],w:.08,bare:true,street:true,h:.72});lip(a+1-.95,-3,.42);
    road(22,8.5); }
  line.push([s+=8,y]);road(18,3.4);crossings.push(s+7);road(14,3.4);road(24,3);line.push([s+=5,y]);
  steps('Metro Stairs','7, 7 and 7 stairs with two landings',[7,7,7],2.6,[['Metro kink rail',-3,.9],['Metro ledge',3,.36,true]]);
  road(34,4.6);
  { const a=s+6;spot('Fountain Square','Pole jam, pad and a last ledge',a,-4);
    features.push({kind:'rail',name:'Bent bollard',s:a-.6,x:-4,colour:'#d8a21b',path:[[0,.04],[1.4,.25],[4,.95]],w:.16,bare:true,jam:true});
    features.push({kind:'rail',name:'Manual pad',s:a-.6,x:1,colour:GRANITE,parts:[['down',6]],w:2.4,box:true,solid:true,bare:true,ledge:true,h:.3});
    flatLedge('Last ledge',a+2,6,11,.45);road(34,3.2); }
  const finish=Math.round(s+8);line.push([finish+110,y-(finish+110-s)*Math.tan(.6*rad)],[finish+400,y-4]);
  return {line,stairs,ways,lips,features,spots,crossings,blocks,finish};
}
export const PLAN=lay();

/* The ground. `line` is the middle of the street with its stairs. Beside every drop a snowed-in ramp goes round it, held up by a wall.
   What you ride on the stairs is the line over the edges of the steps, because skis and boards span two or three of them. */
export function streets(plan=PLAN){
  const STEP=.25, from=-60, n=Math.ceil((plan.finish+400-from)/STEP), raw=new Float64Array(n+1), H=new Float64Array(n+1);let k=1;
  for(let i=0;i<=n;i++){const s=from+i*STEP;while(k<plan.line.length-1&&s>plan.line[k][0])k++;const [a,b]=[plan.line[k-1],plan.line[k]];raw[i]=a[1]+(b[1]-a[1])*clamp((s-a[0])/(b[0]-a[0]),0,1);}
  // Snow fills the corners a little.
  for(let i=0;i<=n;i++){let sum=0;for(let j=-2;j<=2;j++)sum+=raw[clamp(i+j,0,n)]*(3-Math.abs(j));H[i]=sum/9;}
  const main=s=>{const q=clamp((s-from)/STEP,0,n-1.001), i=q|0, t=q-i, a=H[Math.max(0,i-1)], b=H[i], c=H[i+1], d=H[Math.min(n,i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));};
  const slant=Math.tan(SLANT*rad);
  const side=(s,x)=>{if(x>WAY)return -1e9;let y=-1e9;for(const w of plan.ways){if(s<=w.s-1||s>w.s+60)continue;y=Math.max(y,w.y-slant*Math.max(0,s-w.s)-.02);}return y;};
  const bump=(s,x)=>{let h=0;for(const l of plan.lips){const d=s-l.to+l.run;if(d<=0||d>l.run+.3)continue;const up=d<l.run?l.h*(d/l.run)**2:l.h*(1-(d-l.run)/.3), e=(Math.abs(x-l.x)-l.w)/.45;h=Math.max(h,up*(1-ease(e)));}return h;};
  const ground=(s,x)=>Math.max(main(s),side(s,x))+bump(s,x);
  return {at:(s,_,x)=>ground(s,x),centre:()=>0,exact:true,
    flights:plan.stairs.flatMap(f=>f.flights),stairsFrom:WAY,tread:TREAD,rise:RISE, // every step for itself, for boots (onfoot.js)
    // Fronts of houses hold you in, and so does a wall that stands higher than you are. You can always ride or fall off the top of one.
    room(s,x,was=x,y=ground(s,was)){
      x=clamp(x,-HALF+.6,HALF-.6);
      if(x<=WAY+.25&&was>x-1&&side(s,WAY-.01)>Math.max(y,main(s))+.35)return Math.max(x,WAY+.25);
      return x;
    },
    // The walls that hold a ramp up: how high they stand over the stairs at s.
    wall:s=>Math.max(0,side(s,WAY-.01)-main(s)),
    // How far below the skis the snow is drawn, so that the steps show.
    sunk:(s,x)=>{if(x<WAY)return 0;for(const f of plan.stairs)if(s>f.top-.1&&s<f.end)return .2*ease(Math.min((s-f.top+.1)/.25,(f.end-s)/.3));return 0;}
  };
}
// The spot whose run-in, or whose rails, you are at, so you can try it again.
export const spotAt=(spots,s)=>spots&&spots.findLast(o=>s>=o.s-1)||null;

/* How fast somebody who just stands there comes to each spot's run-in, so a second try starts the way the first one did. */
for(const real=streets(), spots=PLAN.spots, o={v2:1};!o.done;){
  let i=0;for(let s=4;i<spots.length;s++){if(s>=spots[i].s)spots[i++].v=Math.max(2,Math.round(Math.sqrt(o.v2)*10)/10);o.v2=Math.max(4,o.v2+2*(9.81*(real.at(s,0,9)-real.at(s+1,0,9))-.045*9.81-.00357*o.v2));}
  o.done=true;
}
export const CITY={
  name:'Foundry Hill · city streets',
  credit:'A made-up city district. Stairs and handrails are the size of everyday ones. No real city, building or logo.',
  land:{along:true},real:streets(),length:PLAN.finish+90,finish:PLAN.finish,roughness:.12,ramp:0,
  width:[[0,HALF*2],[PLAN.finish+90,HALF*2]],features:PLAN.features,spots:PLAN.spots,
  decor:{city:true,time:'evening',title:'FOUNDRY HILL',lodge:'',signs:[],guns:[],nets:[]}
};
