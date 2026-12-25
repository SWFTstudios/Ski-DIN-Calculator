// Grabs have to look like a body could do them: no limb sinking into another, no back wrung past what a back can do, and a hand that travels.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn, advance, release, loadPad } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
import { makeRider, grabIds, grabInfo } from '../public/rider.js';
const cl = x => Math.min(1, Math.max(0, x)), at = (a, b, t) => a.clone().lerp(b, t), D = 180 / Math.PI;
// Shortest gap between two limbs, each a line from one joint to the next.
const gap = (a, b, c, d) => {
  const u = b.clone().sub(a), v = d.clone().sub(c), r = a.clone().sub(c), A = u.dot(u), E = v.dot(v), F = v.dot(r), C = u.dot(r), B = u.dot(v), den = A * E - B * B;
  let s = den > 1e-9 ? cl((B * F - C * E) / den) : 0, t = (B * s + F) / E; if (t < 0) { t = 0; s = cl(-C / A); } else if (t > 1) { t = 1; s = cl((B - C) / A); }
  return a.clone().addScaledVector(u, s).distanceTo(c.clone().addScaledVector(v, t));
};
// How deep each pair of limbs overlaps, in cm, with limbs as thick as the clothes on them.
function overlaps(r, H) {
  const j = r.joints(), chest = [at(j.hip, j.neck, .42), at(j.hip, j.neck, .9)], R = { torso: .082, thigh: .05, arm: .036, fore: .034, shin: .045, head: .062 }, out = {};
  const head = j.neck.clone().add(j.neck.clone().sub(j.hip).normalize().multiplyScalar(.085 * H)), put = (name, thick, d) => { out[name] = (thick * H - d) * 100; };
  for (const i of [0, 1]) {
    const hip = j.hips[i], knee = j.knees[i], foot = j.feet[i], s = 'LR'[i];
    put('thigh' + s + ' chest', R.torso + R.thigh, gap(at(hip, knee, .55), knee, ...chest)); put('knee' + s + ' head', R.head + R.thigh, knee.distanceTo(head)); put('shin' + s + ' chest', R.torso + R.shin, gap(knee, foot, ...chest));
    put('forearm' + s + ' chest', R.torso + R.fore, gap(at(j.elbows[i], j.hands[i], .15), j.hands[i], ...chest));
    for (const k of [0, 1]) { const el = j.elbows[k], hand = j.hands[k], a = 'LR'[k];
      put('forearm' + a + ' thigh' + s, R.fore + R.thigh, gap(el, at(el, hand, .8), at(hip, knee, .2), knee)); put('forearm' + a + ' shin' + s, R.fore + R.shin, gap(el, at(el, hand, .75), knee, at(knee, foot, .8)));
      put('upper arm' + a + ' thigh' + s, R.arm + R.thigh, gap(at(j.shoulders[k], el, .3), el, at(hip, knee, .4), knee)); }
  }
  put('shins', R.shin * 1.6, gap(j.knees[0], j.feet[0], j.knees[1], j.feet[1]));
  return out;
}
for (const sport of ['ski', 'board']) test(sport + ' grabs keep knees, arms and chest out of each other, held, pushed and on the way', () => {
  const bad = [];
  for (const cm of [150, 178, 198]) for (const goofy of [false, true]) { const r = makeRider({ sport, cm, kg: 22 * (cm / 100) ** 2, goofy });
    for (const id of grabIds(sport === 'board')) for (const [w, tweak, room, bone = 0] of [[.5, .5, 5], [.75, .5, 4], [1, 0, 3.5], [1, .5, 3], [1, 1, 2], [.6, .5, 6.5, .5], [.8, .5, 4, .5], [1, .5, 4, .5], [1, 1, 3.5, 1]]) {
      if (bone && !grabInfo(sport === 'board', id).tw) continue;
      r.pose({ holds: { [id]: w }, float: 1, crouch: .5, tweak, bone }); for (const [k, v] of Object.entries(overlaps(r, cm / 100))) if (v > room) bad.push(`${id} ${cm}${goofy ? ' goofy' : ''} at ${w} pushed ${tweak} tweaked ${bone}: ${k} ${v.toFixed(1)} cm`);
      const j = r.joints(), a = j.shoulders[0].clone().sub(j.shoulders[1]), b = j.hips[0].clone().sub(j.hips[1]), turn = a.angleTo(b) * D; if (turn > 75) bad.push(`${id} wrings the back ${turn.toFixed(0)} degrees`);
      const high = (j.feet[0].y + j.feet[1].y) / 2 - j.hip.y; if (high > .1) bad.push(`${id} has the boots ${(high * 100).toFixed(0)} cm above the hips`);
    } r.dispose(); }
  assert.deepEqual(bad, []);
});
// Tweaking: keep pushing once the hand is on and the grab pokes out, ease off and it comes back.
const hill = plainSlope(10), DT = 1 / 60;
function flyer(board = false, left = 2) { const p = Object.assign(spawn(hill, 50, 0), { going: true, level: 'beginner', v: 12, board, popped: true }); p.y += 2; return Object.assign(p, { surface: 'air', vy: 9, left }); }
const run = (p, s, far, sector = 2) => { for (let i = 0; i < s * 60 && p.surface === 'air'; i++) { if (far) loadPad(p, far * Math.sin(sector * Math.PI / 4), far * Math.cos(sector * Math.PI / 4), hill); advance(p, hill, DT, p.board); } return p; };
const down = p => { let n = 0; while (p.surface === 'air' && n++ < 900) advance(p, hill, DT, p.board); return p; };
test('Holding a grab all the way out tweaks it, a tap or a half push does not', () => {
  for (const board of [false, true]) {
    const p = run(flyer(board), .9, 1), plain = run(flyer(board), .9, .6), tap = run(flyer(board), .25, 1);
    assert.ok(p.bone > .95, 'tweaked ' + p.bone); assert.match(p.grabbed, /^Tweaked /); assert.equal(plain.bone, 0); assert.doesNotMatch(plain.grabbed, /Tweaked/);
    assert.equal(p.grabbed, 'Tweaked ' + plain.grabbed); release(tap, hill); run(tap, .5); assert.doesNotMatch(tap.grabbed, /Tweaked/);
    run(p, .35, .55); assert.equal(p.bone, 0, 'easing off brings it back'); assert.match(p.grabbed, /^Tweaked /, 'and it still counts');
    release(p, hill); release(plain, hill); down(p); down(plain); assert.equal(p.surface, 'snow'); assert.ok(p.points > plain.points * 1.2, p.points + ' beats ' + plain.points);
  }
});
test('A tweak is back in before the landing, and moving to another grab starts it clean', () => {
  const p = flyer(true); let last = 1; while (p.surface === 'air') { loadPad(p, 1, 0, hill); advance(p, hill, DT, true); if (p.surface === 'air') last = p.bone; } assert.equal(last, 0); assert.ok(!p.down);
  const q = run(run(flyer(), .9, 1), .12, 1, 5); assert.ok(q.bone < .7); run(q, .9, 1, 5); assert.equal((q.grabbed.match(/Tweaked/g) || []).length, 2);
});
test('Every hand grab has a tweak you can see, and the no-hands moves have none', () => {
  for (const board of [false, true]) { const r = makeRider({ sport: board ? 'board' : 'ski' }), see = (id, bone) => { r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, tweak: 1, bone }); const j = r.joints(); return [...j.feet, ...j.knees, ...j.hands, ...j.elbows, j.neck].map(v => v.clone().sub(j.hip)); };
    for (const id of grabIds(board)) { const g = grabInfo(board, id); assert.equal(!!g.tw, !g.free, id); if (!g.tw) continue; const a = see(id, 0), b = see(id, 1), most = Math.max(...a.map((v, i) => v.distanceTo(b[i]))); assert.ok(most > .08, id + ' only moves ' + (most * 100).toFixed(0) + ' cm'); } r.dispose(); }
});
// From photos of real riders: the legs come up to the hand, the skis stay side by side, and a tweak swings both legs round together.
test('Ski grabs are a tight tuck with the skis together, and a tweaked safety shows its bases', () => {
  const r = makeRider({ sport: 'ski', cm: 178, kg: 70 }), show = (id, bone) => { r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, tweak: bone, bone }); return r.joints(); };
  for (const id of ['safety', 'tail', 'dubtail', 'blunt', 'dubblunt', 'japan', 'cuban', 'stale', 'nose', 'truck']) for (const bone of [0, 1]) {
    const j = show(id, bone), apart = j.feet[0].distanceTo(j.feet[1]), drop = j.hip.y - (j.feet[0].y + j.feet[1].y) / 2;
    assert.ok(apart < .4, `${id} ${bone} boots ${apart.toFixed(2)} m apart`); assert.ok(drop < .55, `${id} ${bone} boots hang ${drop.toFixed(2)} m below the hips`);
  }
  const lean = b => { show('safety', b); r.root.updateMatrixWorld(true); return r.soles().map(v => Math.hypot(v.x, v.z)); }; assert.ok(Math.min(...lean(1)) > .75, 'bases show when tweaked'); r.dispose();
});
