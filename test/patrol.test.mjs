/* Ski patrol: what is closed, what it costs, and that nobody is ever stuck. */
import test from 'node:test';
import assert from 'node:assert/strict';
const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { box[k] = null; } };
const R = await import('../public/patrol.js'), W = await import('../public/wallet.js'), C = await import('../public/course.js'), K = await import('../public/closed.js');
const hills = C.MOUNTAINS.map(m => [m.id, R.closable(m.id, C)]).filter(h => h[1].length);

test('every big mountain closes a few trails, not many, and the same ones all through a slot', () => {
  assert.ok(hills.length >= 9);
  for (const [h, g] of hills) for (let s = 0; s < 12; s++) {
    const a = R.closures(h, g, s, []), total = g.flatMap(x => x[1]).length;
    assert.ok(a.size >= 1 && a.size < total * .4, `${h} closed ${a.size} of ${total}`); assert.deepEqual([...a], [...R.closures(h, g, s, [])]);
    for (const [r, why] of a) { assert.ok(C.RUNS[r], r); assert.ok(why); }
  }
});
test('it changes with the hours, and never shuts a trail you need', () => {
  const [h, g] = hills[0], sets = new Set();
  for (let s = 0; s < 10; s++) { const a = R.closures(h, g, s, []); sets.add([...a.keys()].join()); for (const r of a.keys()) assert.ok(!R.closures(h, g, s, [r]).has(r)); }
  assert.ok(sets.size > 5); assert.notEqual(R.slotOf(0), R.slotOf(R.SLOT));
});
test('the fine is about a third of what you have, so you only get away with it so often', () => {
  const f = R.fine(150, { stops: 0 }); assert.ok(f >= 40 && f <= 60, `fine ${f}`);
  assert.ok(R.fine(150, { stops: 2 }) > f); assert.ok(R.fine(150, { stops: 0, fled: true }) > f); assert.ok(R.fine(150, { stops: 0, cut: .5 }) < f);
  let cash = 150, n = 0; while (n < 20) { const f = R.fine(cash, { stops: n }); if (n >= R.STRIKES - 1 || f > cash) break; cash -= f; n++; } assert.ok(n >= 2 && n <= R.STRIKES, `${n} times`);
  assert.ok(R.fine(0, { stops: 0 }) > 0);
});
test('talking works on some of them, and strict ones never let you off for words or money', () => {
  for (const m of Object.keys(R.MOODS)) for (const [k] of R.SAYS) { const t = R.talk(m, k, 0); assert.ok(t.say); assert.ok(t.off || t.cut > 0); }
  assert.ok(R.SAYS.some(([k]) => R.talk('cool', k, 0).off)); assert.ok(!R.SAYS.some(([k]) => R.talk('strict', k, 0).off));
  assert.ok(!R.cashLine('strict').off); assert.equal(new Set(R.PATROL.map(p => p.mood)).size, 3);
});
test('the test has six pictures, each with one right answer that is on the card', () => {
  for (let i = 0; i < 40; i++) { const q = R.quiz(); assert.equal(q.length, R.ASK); for (const x of q) { assert.ok(x.say.includes(x.right)); assert.ok(x.why); assert.equal(new Set(x.say).size, x.say.length); } }
  assert.ok(R.NEED < R.ASK);
});
test('what you earn pays the resort first, and you can buy nothing until it is paid', () => {
  const c0 = W.cash(); if (c0) W.spend(c0, 'x'); W.earn(30, 'tips'); assert.equal(W.cash(), 30);
  W.owe(W.cash() + 50, 'resort'); assert.equal(W.cash(), 0); assert.equal(W.owes(), 50);
  W.earn(20, 'tips'); assert.equal(W.cash(), 0); assert.equal(W.owes(), 30); assert.ok(!W.spend(1, 'cola'));
  W.repay(R.SHIFT); assert.equal(W.owes(), 30 - R.SHIFT); W.earn(25, 'tips'); assert.equal(W.owes(), 0); assert.equal(W.cash(), 25 - (30 - R.SHIFT));
});
test('an old or broken save is mended', () => {
  for (const o of [null, {}, { day: 'x', pocket: ['beer', 3], held: {}, stops: -4 }]) { const c = R.patrol(o); assert.deepEqual(c.pocket, []); assert.equal(c.held, null); assert.ok(c.stops >= 0); }
});
test('nothing here has alcohol or smoking in it', () => {
  assert.ok(!/\bbeers?\b|\bwine\b|alcohol|smok|cigar|vodka/i.test(JSON.stringify([R.GOODS, R.SAYS, R.PATROL, R.CODE, R.LOITER, R.RESTING]).replace(/root beer/gi, ''))); assert.equal(R.GOODS.rootbeer[0], 'root beer');
});
test('the maps ask closed.js', () => {
  K.setClosed(new Map([['a', 'Wind']])); assert.equal(K.closedWhy('a'), 'Wind'); const n = K.closedTurn(); K.setClosed(null); assert.ok(!K.closedWhy('a')); assert.notEqual(K.closedTurn(), n);
});

test('patrol follows turns, reverses at the end and moves on standalone runs',()=>{
  const [advance]=R.patrolRoutes({open:true,trails:[{id:'a',p:[[0,0],[50,0],[50,40]]}]},[{id:'a'}]);
  assert.equal(advance(0).s,42);
  assert.equal(advance(2).x,2);
  assert.equal(advance(8).x,38);
  assert.equal(advance(1).x,33);
  const [run]=R.patrolRoutes({finish:500},[{id:'a',s:34}]);
  assert.equal(run(1).s,85);
});
test('patrol needs a clear view, with a blind spot behind and a limited range',()=>{
  const c={height:()=>0}, q={s:0,x:0,way:0}, sees=s=>R.seesRider(c,q,{s,x:0});
  assert.ok(sees(50)&&sees(-7));assert.ok(!sees(-30)&&!sees(70));
  c.block=s=>s>20&&s<23;assert.ok(!sees(50));
  c.block=null;c.height=s=>s>20&&s<25?4:0;assert.ok(!sees(50));
});
test('a hidden turn does not move the last sighting, and being spotted resets the search',()=>{
  const p={s:40,x:0}, c={height:()=>0}, chase=R.pursuit({s:0,x:0,v:5,way:0},p);
  p.x=30;c.block=(s,x)=>x>5&&x<10;
  for(let i=0;i<20;i++)chase.step(c,p,.1,14);
  assert.equal(chase.q.x,0);assert.ok(chase.q.s>10&&chase.unseen>1.9);
  c.block=null;chase.step(c,p,.1,14);
  assert.equal(chase.unseen,0);assert.ok(chase.q.x>0);
});

test('the ride loop waits for sight, allows both escapes and still catches a stopped rider',async t=>{
  const {makePatrol}=await import('../public/patrolui.js');
  const old=globalThis.document;
  t.after(()=>{globalThis.document=old;K.setClosed(null);});
  let time=10000;
  t.mock.method(performance,'now',()=>time);
  globalThis.document={createElement:()=>({setAttribute(){}}),querySelector:()=>({})};
  for(const ending of ['distance','cover','caught']){
    let saved={},screen='',blocked=true;
    const c={finish:500,half:()=>20,height:()=>0,block:(s,x)=>blocked&&s>102&&s<106};
    const p={s:120,x:0,v:0,stats:{},surface:'snow'};
    const view={ropes(){},move(){this.on=true;},off(){this.on=false;}};
    const world={atlas:()=>({course:c,run:'a'}),patrol:view};
    const ui=makePatrol({host:{append(){}},wallet:{owes:()=>0,cash:()=>500},saved:()=>saved,
      put:o=>saved=o,save(){},world:()=>world,clock:()=>({day:1,now:10}),needs:()=>[],keep(){},
      course:()=>({MOUNTAINS:[],landsOf:()=>[]}),open:()=>!!screen,no:()=>false,news(){},esc:x=>x,sheet:s=>screen=s});
    const ride=n=>{for(let i=0;i<n;i++){time+=100;ui.tick(p);}};
    ride(1);K.setClosed(new Map([['a','Wind']]));ride(10);
    assert.equal(ui.chased,false);
    blocked=false;ride(5);assert.equal(ui.chased,true);
    if(ending==='distance'){p.s=300;ride(32);}
    if(ending==='cover'){blocked=true;ride(52);}
    if(ending==='caught'){ride(60);assert.match(screen,/Pay the/);assert.equal(saved.caught,1);}
    else {assert.equal(ui.chased,false);assert.equal(saved.away,1);assert.equal(saved.stops,0);}
  }
});
