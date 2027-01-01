import test from 'node:test'; import assert from 'node:assert/strict';
import { MONO, PROFILES, SHAPES, DEFAULT, LIMITS, BARS, build, feel, bar, clean, tagOf, fromTag } from '../public/shapes.js';
import { MODELS } from '../public/models.js';
import { setupOf, store, look, fromModel } from '../public/rig.js';
import { plank } from '../public/kit.js'; import { makeRider } from '../public/rider.js'; import { publicLook } from '../src/api.js';
const kinds = ['board', 'ski'], ts = Array.from({ length: 81 }, (_, i) => i / 40 - 1);

test('without a setup nothing about the ride or the picture changes', () => {
  for (const k of kinds) { const b = build(null, k === 'board', 1.6); assert.equal(b.plain, true); assert.equal(feel(b), null); assert.ok(ts.every(t => b.slack(t) === 0)); assert.deepEqual(b.give, { nose: 1, tail: 1, mid: 1 }); }
});
test('every camber on every shape builds a solid whose numbers make sense', () => {
  for (const k of kinds) for (const profile of Object.keys(PROFILES[k])) for (const shape of Object.keys(SHAPES[k])) {
    const b = build(shape === 'mono' ? MONO : { ...DEFAULT[k], profile, shape }, k === 'board', k === 'board' ? 1.56 : 1.78), name = `${k} ${shape} ${profile}`;
    for (const t of ts) { assert.ok(b.wide(t) > 0 && b.wide(t) < .36, name); assert.ok(b.lift(t) >= 0 && b.lift(t) < .2, name); assert.ok(Math.abs(b.slack(t)) < .02, name + b.slack(t)); }
    const g = plank(b), a = g.attributes.position.array; assert.ok(a.every(Number.isFinite), name); assert.ok(b.edge < b.L && b.edge > b.L * .4, name);
    for (const [q, v] of Object.entries(feel(b, 1.78))) assert.ok(q === 'trim' ? Math.abs(v) <= 1 : q === 'carve' ? v >= 0 && v <= 1 : v >= .15 && v <= 2, name + q); for (const q in BARS) { const v = bar(q, feel(b, 1.78)); assert.ok(v >= 0 && v <= 100, name + q); }
  }
});
test('an emptied number is worked out again', () => { for (const k of kinds) for (const shape of Object.keys(SHAPES[k])) { const b = build({ ...DEFAULT[k], shape, tail: undefined, radius: undefined, setback: undefined }, k === 'board', 1.6); assert.ok(b.tail > .05 && b.radius > 3 && Number.isFinite(b.ahead)); } });
test('the makers’ guides hold: camber grips and pops most, rocker floats and butters most, long is steady, soft butters', () => {
  for (const k of kinds) { const f = (profile, o) => feel(build({ ...DEFAULT[k], shape: 'twin', profile, ...o }, k === 'board', 1.6), 1.75), c = f('camber'), r = f('rocker');
    assert.ok(c.hold > r.hold && c.pop > r.pop && r.float > c.float && r.butters > c.butters && r.quick > c.quick); assert.ok(f('camber', { len: 170 }).hold > f('camber', { len: 145 }).hold); assert.ok(f('camber', { stiff: 2 }).butters > f('camber', { stiff: 9 }).butters); }
});
test('real skis and boards: every size is one the page accepts, and finds its way in whole', () => {
  for (const k of kinds) for (const m of MODELS[k]) { assert.ok(PROFILES[k][m.p] && SHAPES[k][m.s], m.m);
    for (const z of m.z) { const o = fromModel(m, z), c = clean(o, k === 'board'); for (const q of Object.keys(LIMITS[k])) if (typeof o[q] === 'number') assert.equal(c[q], o[q], `${m.b} ${m.m} ${z[0]} ${q}`); assert.ok(feel(build(c, k === 'board', 1.6))); } }
  assert.equal(look('board', 'super doa')[0].m, 'Super DOA'); assert.ok(look('ski', 'arv 100').length === 1); assert.equal(look('ski', 'nothing like it').length, 0);
});
test('a setup is kept, the bindings keep their sizes, and the standard ones come back', () => {
  let g = { len: 175, waist: 90, bsl: 300, mine: { bsl: 1 } }; const m = look('ski', 'arv 100')[0]; g = JSON.parse(JSON.stringify(store(g, false, { ...DEFAULT.ski, ...fromModel(m, m.z[0]) })));
  assert.equal(g.skiBrand, 'Armada'); assert.equal(g.len, m.z[0][0]); assert.equal(g.waist, m.z[0][2]); assert.equal(g.bsl, 300); assert.ok(g.mine.bsl && g.mine.len); assert.equal(setupOf(g, false).radius, m.z[0][4]);
  g = store(g, false, { ...setupOf(g, false), len: 181 }); assert.equal(g.skiModel, m.m); assert.equal(setupOf(g, false).len, 181); const off = store(g, false, null); assert.equal(setupOf(off, false), null); assert.equal(off.len, 181);
  const b = store({}, true, { ...DEFAULT.board, len: 157, stance: 55 }); assert.equal(setupOf(b, true).stance, 55); assert.equal(setupOf(store(b, true, null), true), null);
  assert.equal(setupOf(null, true), null); assert.equal(clean({ len: 9999, profile: 'constructor' }, true).profile, undefined); assert.equal(clean({ len: 9999 }, true).len, LIMITS.board.len[1]);
});
test('friends see the kind of ski or board and never its length', () => {
  const o = { ...DEFAULT.board, shape: 'fish', profile: 'rocker', len: 149 }, tag = tagOf(o); assert.equal(tag, 'fish-rocker'); assert.deepEqual(fromTag(tag, true), { profile: 'rocker', shape: 'fish' }); assert.equal(fromTag('<b>-x', true), null);
  const seen = JSON.stringify(publicLook({ kit: 'night', wear: { ride: tag } })); assert.ok(seen.includes(tag)); assert.ok(!JSON.stringify(publicLook({ kit: 'night', wear: { ride: { len: 149 } } })).includes('149'));
});
test('camber shows in the air and is flat under a standing rider, and set back moves the board', () => {
  const r = makeRider({ sport: 'board', cm: 178, ride: { ...DEFAULT.board, len: 156, setback: 3 } }), y = () => { const a = r.deck.children[0].geometry.attributes.position; return Array.from({ length: a.count }, (_, i) => a.getY(i)); };
  r.pose({ crouch: .4 }); const down = y(); r.pose({ crouch: .4, hung: 1 }); const up = y(), most = Math.max(...up.map((v, i) => Math.abs(v - down[i]))); assert.ok(most > .003 && most < .02, String(most)); r.pose({ crouch: .4 }); assert.ok(y().every((v, i) => Math.abs(v - down[i]) < 1e-6)); assert.ok(Math.abs(r.plank.ahead - .03) < 1e-9); r.dispose();
});

test('Every way to stand is one the board page takes, and the page knows it again',async()=>{
  const {STANCES,stanced,stanceOf,clean,build}=await import('../public/shapes.js');
  for(const id of Object.keys(STANCES))for(const tall of [1.1,1.5,1.75,2.05]){
    const o=stanced(id,tall);assert.deepEqual(clean(o,true),o,`${id} ${tall}`);assert.equal(stanceOf(o),id);assert.ok(o.front>o.back);
    const b=build({profile:'camber',shape:'twin',...o},true,1.55);assert.ok(Math.abs(b.turned[0]-o.front*Math.PI/180)<1e-9);
  }
  assert.ok(stanced('park').stance>stanced('powder').stance);assert.ok(stanced('powder').setback>0);assert.equal(stanceOf({front:12,back:-3}),'');
});
