/* How busy the mountain is. The numbers start from real ones: how many people a resort sees in a season, how long the season is and how much
   ground there is to ride. From those comes how many skiers are on an acre of trail on an ordinary day, and the hill is filled to match, a bit
   different each time. No graphics in here. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ACRE=4047;
/* visits: skier visits in a season. days: days open. acres: ground you can ride. `sure` says the visits were published; the rest are our own
   estimates from the size of the place and what its neighbours see. The sources are in docs/population.md. */
export const PLACES={
  breckenridge:{visits:1650e3,days:170,acres:2908,sure:true},
  keystone:{visits:1200e3,days:170,acres:3149,sure:true},
  parkcity:{visits:1400e3,days:140,acres:7300,sure:true},
  mammoth:{visits:1300e3,days:190,acres:3500,sure:true},
  killington:{visits:825e3,days:170,acres:1509,sure:true},
  ruka:{visits:500e3,days:200,acres:200,sure:true},
  copper:{visits:900e3,days:165,acres:2450},
  tremblant:{visits:600e3,days:140,acres:627},
  bigbear:{visits:800e3,days:135,acres:438},
  buttermilk:{visits:150e3,days:115,acres:470},
  steez:{visits:500e3,days:150,acres:900} // our own mountain, an ordinary middle-sized one
};
const ALSO={freeway:'breckenridge',payday:'parkcity',dreammaker:'killington',superstar:'killington'};
export const placeOf=(run,mountain)=>PLACES[mountain]?mountain:ALSO[String(run).split('~')[0]]||'steez';
// Of everyone who comes, three in four are there at once. Of those, 41 in 100 are riding down, and 25 are at the base or in a lodge; the rest are on lifts and in line.
export const HERE=.75, RIDING=.41, RESTING=.25;
/* Easy trails are the crowded ones. These follow the crowding that resorts plan for (12 to 15 people an acre on the easiest trails, 1 to 4 on the
   hardest), against the average of the whole mountain, back bowls and woods included. */
const LEVEL={green:2.4,blue:1.6,red:1.1,park:1.5,black:.8,double:.5,free:.4,bowl:.35,glade:.25,'':1.4};
export const EASY={first:{green:3,blue:1,'':1,park:.2},cruiser:{green:3,blue:3,red:1.5,'':2,park:.5,black:.4,bowl:.4},carver:{green:.6,blue:2,red:3,black:2.5,double:1,'':2,bowl:1.5,park:.4},
  racer:{green:.3,blue:1.4,red:2,black:2,double:.8,'':1.2,park:.2},park:{green:.7,blue:1.2,red:1,black:.7,'':2,park:8,glade:.4,free:.5},trees:{green:.2,blue:.6,red:.8,black:1.6,double:2.4,glade:6,bowl:4,free:4,'':1,park:.4}};

const hash=(...n)=>{let h=2166136261;for(const v of n)for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return (h>>>0)/4294967296;};
/* One day on the hill: a weekday, or a weekend, when about twice as many come. Then every day is a little different. */
export function newDay(rand=Math.random){
  const weekend=rand()<2/7, spread=Math.exp((rand()+rand()+rand()-1.5)*.5);return {weekend,busy:(weekend?1.6:.76)*spread,seed:Math.floor(rand()*1e9)};
}
// A count drawn at random around `mean`, the way people really turn up: often none at a quiet spot, now and then a bunch. `u` is from 0 to 1.
export function poisson(mean,u){let p=Math.exp(-mean), sum=p, n=0;while(u>sum&&n<60){n++;p*=mean/n;sum+=p;}return n;}
export const peopleHere=(place,day)=>{const p=PLACES[place]||PLACES.steez;return p.visits/p.days*day.busy*HERE;};
// Riders on an acre here, on average over the whole mountain.
export const anAcre=(place,day)=>peopleHere(place,day)*RIDING/(PLACES[place]||PLACES.steez).acres;
const WANT={few:.4,real:1,busy:2.4}, CELL=170;
/* How many riders should be near you now. `where` says what kind of place this is:
   level: the color of the trail. half: metres from its middle to its edge. down: 0 at the top to 1 at the bottom, or null in free roam.
   lift: metres to the nearest lift station, in free roam. off: metres off the nearest trail. cell: a name for this stretch of hill. */
export function wanted(place,day,where,want='real',u){
  if(want==='off')return 0;
  const {level='',half=17,down=null,lift=null,off=0,cell=''}=where, area=400*2*Math.min(half,30)/ACRE; // 400 metres of trail: most of it below you
  // The way out at the bottom is where everyone meets. Far from a lift you may be on your own.
  const spot=down!==null?.8+.2*clamp((.12-down)/.12,0,1)+.9*clamp((down-.7)/.3,0,1):1.7-1.35*clamp(((lift??400)-150)/700,0,1);
  const mean=anAcre(place,day)*(LEVEL[level]??1.4)*spot*area*(WANT[want]||1)*Math.exp(-Math.max(0,off)/25);
  return poisson(Math.min(mean,40),u??hash(day.seed,cell));
}
export const cellAt=(name,s,x=0)=>name+':'+Math.floor(s/CELL)+':'+Math.floor(x/CELL);
/* How many people to draw at a base when the device can draw `room` of them. `big` is the size of the base, 3 for a resort town to 0 for a hut far
   up the mountain (village.js). Half of them are there however quiet the resort is, so no base looks deserted; the real numbers decide the rest. */
export const atBase=(place,day,room,want='real',big=3)=>want==='off'?0:Math.round(room*clamp((.5+.5*Math.sqrt(peopleHere(place,day)*RESTING/2600))*(want==='few'?.5:want==='busy'?1.35:1),.3,1)*[.14,.5,.8,1][big]);
