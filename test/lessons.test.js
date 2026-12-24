const test=require('node:test'),assert=require('node:assert/strict');
const steps=require('../public/lessons.js'),{all,byId}=require('../public/tricks.js');
test('Every lesson covers a valid range with a cue and three body details for both stances',()=>{
  for(const t of all)for(const goofy of [true,false]){
    let prev=-1;
    for(const s of steps(t,goofy)){
      assert.ok(s.lo>prev&&s.lo>=0&&s.hi>s.lo&&s.hi<=({rail:27,drop:28}[t.motion.kind]||30),t.id);
      prev=s.lo;
      for(const k of ['title','thought','eyes','body','feet'])assert.ok(s[k]?.trim()&&!/undefined|NaN/.test(s[k]),t.id+' '+k);
    }
  }
});
test('Contact, exit and switch cues agree with the rail sequence',()=>{
  assert.equal(steps(byId.rail).length,7);
  assert.match(steps(byId.swout).at(-1).title,/switch/);
  assert.match(steps(byId['b-fs-lipslide'],true)[0].thought,/left/);
  assert.match(steps(byId['b-fs-lipslide'],false)[0].thought,/right/);
  assert.match(steps(byId['b-fs-lipslide'],false)[2].thought,/Rear foot/);
  assert.match(steps(byId['b-fs-boardslide'],true)[2].thought,/Lead foot/);
});
test('Joint overlay tracks poses and turns off when leaving study',async()=>{
  const {makeRider,perform}=await import('../public/rider.js');
  for(const sport of ['ski','board']){
    const r=makeRider({sport});r.diagram(true);
    const layer=r.body.children.at(-1);
    assert.equal(layer.children.length,14);
    for(const t of all.filter(x=>x.sport===sport))for(const s of steps(t)){
      perform(r,t.motion,(s.lo+s.hi)/2,1);
      assert.ok(layer.children.every(x=>Number.isFinite(x.position.length())&&x.scale.y>0),t.id);
    }
    r.diagram(false);assert.equal(layer.visible,false);r.dispose();
  }
});
test('Pressure hints correspond to changing contact, not fixed step labels',async()=>{
  const {makeRider,perform}=await import('../public/rider.js');
  const r=makeRider({sport:'ski'});
  const hint=(id,d)=>perform(r,{...byId[id].motion,guide:true},d,0).support;
  assert.equal(hint('carve',3),'Left ski');
  assert.equal(hint('carve',10),'Right ski');
  assert.equal(hint('rail',8.5),'Airborne');
  assert.equal(hint('rail',11),'Flat skis');
  assert.equal(hint('swap',13),'Airborne');
  assert.equal(steps(byId.swap)[4].title,'Front swap');
  assert.equal(steps(byId.pretz)[4].title,'Blind swap');
  r.dispose();
});
