// Edits that look cut by a professional: cuts on the beat, the best trick on the drop, moving words, music and the cuts between shots.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/angles.js';
import SOUNDTRACK from '../public/soundtrack.js';
import studio from '../public/studio.js';
import PROCUT from '../public/procut.js';
import looks from '../public/looks.js';
const {EDIT}=studio, {LOOKS}=looks;
const T=(off,land,name,rail)=>({off,best:(off+land)/2,land,name,rail});
const MANY=[T(3,4.1,'Left 360° · Mute'),T(8,9.6,'Boardslide',true),T(14,15.5,'Switch Right 720° · Safety'),T(20,20.9,'Jump'),T(27,28.7,'Left 1080° · Tail'),T(36,37.1,'Left 540°')];
const RIDES=[[MANY,45],[MANY.slice(0,1),9],[MANY.slice(2,3),17],[[],20],[[],3],[[T(.4,1.2,'A')],1.6],[MANY.slice(4,5),29]];
const starts=e=>{let at=0;return e.clips.map(c=>{const a=at;at+=EDIT.span(c);return a;}).concat(at);};
const make=(style,tricks,length,o)=>PROCUT.make(EDIT.start({length},'near'),style,structuredClone(tricks),length,o);

test('every cut of every pro edit is on a beat, and the best trick leaves the lip on the drop',()=>{
  for(const style of Object.keys(PROCUT.STYLES))for(const [tricks,length] of RIDES)for(const secs of PROCUT.LENGTHS)for(const seed of [0,1,2]){
    const e=make(style,tricks,length,{secs,seed}), at=`${style} ${tricks.length} tricks ${length} s, ${secs} s, version ${seed}`, b=SOUNDTRACK.tempo(e.music), drop=PROCUT.drop(e);
    assert.ok(e.clips.length&&e.clips.length<160,at);
    for(const c of e.clips){assert.ok(c.from>=-1e-6&&c.to<=length+1e-6&&c.to-c.from>.05,`${at} ${JSON.stringify(c)}`);assert.ok(Object.hasOwn(ANGLES.LIST,c.angle.id)&&!ANGLES.LIST[c.angle.id].shot,at+' '+c.angle.id);assert.ok((c.ramp||[]).every(([t,f],i,a)=>f>0&&(!i||t>a[i-1][0])),at);}
    if(length>5)for(const s of starts(e).slice(1,-1)){const k=(s-drop)/b;assert.ok(Math.abs(k-Math.round(k))*b<.02,`${at}: a cut at ${s.toFixed(3)}, drop ${drop.toFixed(3)}, beat ${b.toFixed(3)}`);}
    assert.ok(EDIT.length(e)<=secs*1.35+2,`${at}: ${EDIT.length(e)}`);
    if(tricks.length>3&&secs===15)assert.ok(EDIT.length(e)>12,`${at}: ${EDIT.length(e)}`);
  }
});
test('it opens with the best trick, stops before the landing, and shows it whole on the drop',()=>{
  const e=make('hype',MANY,45,{secs:15}), hook=e.clips[0], big=e.clips.find(c=>c.drop);
  assert.ok(hook.to>27&&hook.to<28.7&&hook.quiet&&hook.texts.length===1);assert.ok(EDIT.span(hook)>1&&EDIT.span(hook)<2.2);
  assert.equal(big.drop,27);assert.ok(big.from<=27&&big.to>28.7);const land=EDIT.when({clips:[big]},28.7), b=.4;assert.ok(Math.abs(land/b-Math.round(land/b))<.05,'the landing is on a beat too');
  for(let i=1;i<e.clips.length;i++)assert.ok(e.clips[i].angle.id!==e.clips[i-1].angle.id||e.clips[i].from!==e.clips[i-1].from);
});
test('another version is another film, and the same version is the same film',()=>{
  const a=make('hype',MANY,45,{seed:1}), b=make('hype',MANY,45,{seed:2});assert.notDeepEqual(a.clips,b.clips);assert.deepEqual(a.clips,make('hype',MANY,45,{seed:1}).clips);
});
test('a crash is never the big moment',()=>{const e=make('hype',MANY,45,{fell:t=>t.off===27});assert.equal(e.clips.find(c=>c.drop).drop,14);});
test('a film from several runs never crosses from one into the next',()=>{
  const spans=[[0,22],[26,45]];for(const secs of [15,60])for(const c of make('hype',MANY,45,{secs,spans}).clips)assert.ok(spans.some(([a,z])=>c.from>=a-1e-6&&c.to<=z+1e-6),JSON.stringify(c));
});
test('cuts made by hand can be put on the beat',()=>{
  const e=EDIT.start({length:40},'near');e.music={id:'neon',level:1,ride:.5};e.clips=[{from:0,to:3.1,rate:1},{from:5,to:7.77,rate:.5},{from:12,to:14.2,rate:1,drop:13.3},{from:20,to:21.05,rate:1}].map(c=>({...c,cam:'mid',look:[0,0]}));
  assert.ok(PROCUT.snap(e,()=>[0,40]));const b=SOUNDTRACK.tempo(e.music), d=PROCUT.drop(e);for(const s of starts(e).slice(0,-1)){const k=(s-d)/b;assert.ok(Math.abs(k-Math.round(k))*b<.01,s+' '+d);}
  assert.equal(e.clips[2].drop,13.3);assert.ok(!PROCUT.snap(e,()=>[0,40]),'nothing left to do');
});
test('the cut between two shots pushes on both sides and is over in time',()=>{
  for(const kind of Object.keys(PROCUT.CUTS)){
    const e={clips:[{from:0,to:2,rate:1},{from:5,to:7,rate:1,into:kind}]};assert.ok(LOOKS.push(PROCUT.going(e,1.95)).on,kind);assert.ok(LOOKS.push(PROCUT.going(e,2.05)).on,kind);assert.ok(!LOOKS.push(PROCUT.going(e,1.5)).on&&!LOOKS.push(PROCUT.going(e,2.5)).on,kind);
    for(let t=1.8;t<2.3;t+=.01)assert.ok(Object.values(LOOKS.push(PROCUT.going(e,t))).every(v=>typeof v==='boolean'||Number.isFinite(v)),kind);
  }
});
test('words stay out of the way of the apps, and the hook does not use up a trick’s name',()=>{
  const R=PROCUT.room(1080,1920);assert.ok(R.y>=210&&1920-R.y-R.h>=320&&R.x>=60&&1080-R.x-R.w>=120);
  const e=make('hype',MANY,45), calls=MANY.map(t=>({off:t.off,land:t.land,text:t.name})), names=PROCUT.tags(e,calls), best=names.find(n=>n.text.includes('1080'));
  assert.equal(names.length,new Set(names.map(n=>n.text)).size);assert.ok(Math.abs(best.at-PROCUT.drop(e))<.01);for(let i=1;i<names.length;i++)assert.ok(names[i].at>=names[i-1].to-1e-6);
});
test('a broken file is cleaned',()=>{
  const e={type:'x',music:{id:'__proto__'},tune:{light:9,evil:1},clips:[{from:0,to:1,rate:1,into:'boom',drop:'a',texts:[{t:0,text:'hi',secs:99,place:'?'},{t:'z',text:'no'},null]}]};PROCUT.tidy(e);
  assert.ok(!e.type&&!e.music&&e.tune.light===1&&!e.tune.evil);assert.deepEqual(e.clips[0],{from:0,to:1,rate:1,texts:[{t:0,text:'hi',secs:8,place:'mid'}]});
});
test('every track is about as loud as the next, never clips, and its own beat can be found in it',async()=>{
  for(const id of Object.keys(SOUNDTRACK.LIST)){
    const p=await SOUNDTRACK.compose(id), loud=x=>{let s=0,m=0;for(const c of x)for(const v of c){s+=v*v;m=Math.max(m,Math.abs(v));}return [Math.sqrt(s/x[0].length/2),m];};
    const [full,peak]=loud(p.full), [calm]=loud(p.calm);assert.ok(full>.17&&full<.22&&peak<.95,`${id} ${full} ${peak}`);assert.ok(calm<full*.5,id);
    const x=new Float32Array(Math.round(.2*44100)+p.calm[0].length+p.full[0].length*2);let o=Math.round(.2*44100);for(const part of [p.calm,p.full,p.full]){for(let i=0;i<part[0].length;i++)x[o+i]=(part[0][i]+part[1][i])/2;o+=part[0].length;}
    const f=SOUNDTRACK.listen(x,44100), want=SOUNDTRACK.LIST[id].bpm, k=want/f.bpm;assert.ok(Math.abs(k-Math.round(k))<.01,`${id}: ${f.bpm}`);assert.ok(Math.abs(f.drop-.2-p.bar*4)<.05,`${id}: ${f.drop}`);
  }
});
test('the music goes off at the drop, and the calm part runs right up to it',()=>{
  const s={beat:.4,bar:1.6}, l=SOUNDTRACK.plan(s,{drop:5,total:15}), of=k=>l.find(x=>x[0]===k);
  assert.equal(of('full')[1],5);assert.ok(of('calm')[1]===0&&of('calm')[2]<5&&of('calm')[2]>4.5);assert.ok(Math.abs((of('calm')[3]+5)%6.4)<1e-9,'the loop ends as the drop comes');
  assert.deepEqual(SOUNDTRACK.plan({own:true,drop:30},{drop:5,total:15}),[['b',0,15,25,false]]);assert.deepEqual(SOUNDTRACK.plan({own:true,drop:2},{drop:5,total:15}),[['b',3,15,0,false]]);
});
