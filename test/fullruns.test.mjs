import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
// Name, measured drop, and the flattest and steepest the middle of the trail may be over 20 m, in degrees.
const HILLS=[['payday',382,2,21],['dreammaker',442,-5,31],['superstar',361,12,30],
  ['rukafis',170,3,28],['rukavuosseli',168,2,20],['rukapark',112,.5,22],['rukalong',167,0,15]];
const go=(course,s,x,v,level='advanced')=>{const p=Object.assign(spawn(course,s,x),{going:true,v,level,grade:course.pitch(s)});p.vy=v*p.grade/Math.hypot(1,p.grade);return p;};
for(const [name,fall,low,high] of HILLS){
  const c=makeCourse(RUNS[name]), bare=makeCourse({...RUNS[name],features:[]});
  // How fast the bare hill has you going at each metre, standing up in a straight line.
  const speed=[];{const p=go(bare,4,0,2);for(let t=0;!p.done&&t<200;t+=1/120){advance(p,bare,1/120);speed[p.s|0]??=p.v;}}
  const at=s=>{while(speed[s|0]===undefined)s--;return speed[s|0];};
  test(name+': the hill keeps its measured drop and steepness',()=>{
    const drop=c.base(0)-c.base(c.finish);assert.ok(Math.abs(drop-fall)<3,'drop '+drop);
    for(let s=10;s<c.finish-10;s+=5){const a=Math.atan((bare.base(s-10)-bare.base(s+10))/20)*180/Math.PI;assert.ok(a>low&&a<high,`${a} degrees at ${s}`);}
    assert.ok(Math.abs(c.pitch(c.length-5))<.08);
  });
  test(name+': the snow has no cracks and the drawn bends stay gentle',()=>{
    for(let x=-14;x<=14;x+=3.5)for(let s=1;s<c.length;s+=.5){
      const step=Math.abs(c.height(s+.05,x)-c.height(s,x));
      assert.ok(step<.35||c.features.some(f=>f.kind==='jump'&&Math.abs(s-f.s-f.lip)<.3),`step ${step} at ${s},${x}`);
    }
    for(let s=0;s<c.finish;s+=5)assert.ok(Math.abs(c.bend(s))<.37,'bend at '+s);
  });
  test(name+': the bare hill carries you to the finish without a fall',()=>{
    for(const x of [-6,0,6]){const p=go(bare,4,x,2);let t=0;for(;!p.done&&t<200;t+=1/120)advance(p,bare,1/120);
      assert.ok(p.done,'stuck at '+p.s);assert.equal(p.stats.falls,0);assert.ok(Math.max(...speed.filter(Boolean))<34);}
  });
  test(name+': every jump fits the speed of the hill, and every rail can be ridden',()=>{
    for(const f of c.features.filter(f=>f.kind!=='roller')){
      const v=at(f.s-15), p=go(c,f.s-15,f.x,v,f.kind==='rail'?'beginner':'advanced');let used=false;
      assert.ok(Math.abs(f.x)+(f.width||f.w)/2<c.half(f.s),f.name+' is off the trail');
      for(let i=0;i<1500&&p.s<f.s+f.end+25;i++){
        p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);
        if(f.kind==='rail')used||=p.rail===f;else if(p.surface==='air'&&p.s>f.s+f.lip)used=true;else if(used)break;
      }
      assert.ok(used,f.name);assert.equal(p.stats.falls,0,f.name);
      if(f.kind==='jump'){const into=(p.s-f.s-f.knuckle)/f.land;assert.ok(into>.05&&into<.55,`${f.name} at ${v.toFixed(1)} m/s: ${into}`);}
      const next=c.features.find(g=>g.s>f.s+3&&Math.abs(g.x-f.x)<((g.width||g.w)+(f.width||f.w))/2);assert.ok(!next||next.s>f.s+f.end+15,f.name+' runs into '+next?.name);
    }
  });
}
test('Killington keeps its superpipe walls, with nothing built between them',()=>{
  const c=makeCourse(RUNS.dreammaker);
  for(const s of [1510,1560,1610]){
    const floor=c.height(s,-3), rim=side=>Math.max(...Array.from({length:22},(_,i)=>c.height(s,-3+side*(8+i))))-floor;
    for(const side of [1,-1])assert.ok(rim(side)>3&&rim(side)<9,`wall ${rim(side)} at ${s}, side ${side}`);
  }
  assert.ok(!c.features.some(f=>f.s+f.end>1480));
});
test('Terrain files are served and saved for offline use',()=>{
  for(const name of ['payday','dreammaker','superstar','ruka'])for(const f of ['src/worker.js','public/sw.js'])assert.ok(readFileSync(f,'utf8').includes(`'/${name}.js'`),f);
});
test('Popped at the speed the hill gives, the Star booter holds you up for about as long as a real big jump',()=>{
  const c=makeCourse(RUNS.superstar), f=c.features.find(f=>f.name==='Star booter'), s=f.s-170, g=c.pitch(s);
  const p=Object.assign(spawn(c,s,f.x),{going:true,v:8,vy:8*g/Math.hypot(1,g),level:'advanced',grade:g});
  while(p.surface==='snow'||p.s<f.s+f.lip-1){if(p.surface==='snow'&&p.lipIn!==null&&p.lipIn<.05){p.crouch=.8;pop(p,c);}advance(p,c,1/120);}
  let t=0;while(p.surface==='air'){advance(p,c,1/120);t+=1/120;}
  assert.ok(t>2&&t<2.5,t);assert.equal(p.stats.falls,0);assert.ok(p.s<f.s+f.end);
});
test('Ruka is the only place at night, and each of its runs credits the survey and the map',()=>{
  for(const [name,run] of Object.entries(RUNS)){
    assert.equal(!!run.decor.night,name.startsWith('ruka'),name);
    if(run.decor.night)for(const who of ['ArcticDEM','Polar Geospatial Center','OpenStreetMap'])assert.ok(run.credit.includes(who),name+' '+who);
  }
});
