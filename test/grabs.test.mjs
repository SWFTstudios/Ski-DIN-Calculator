// Grabs have to look like a body could do them: no limb sinking into another, no back wrung past what a back can do, and a hand that travels.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider, grabIds } from '../public/rider.js';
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
    for (const id of grabIds(sport === 'board')) for (const [w, tweak, room] of [[.5, .5, 5], [.75, .5, 4], [1, 0, 3.5], [1, .5, 3], [1, 1, 2]]) {
      r.pose({ holds: { [id]: w }, float: 1, crouch: .5, tweak }); for (const [k, v] of Object.entries(overlaps(r, cm / 100))) if (v > room) bad.push(`${id} ${cm}${goofy ? ' goofy' : ''} at ${w} pushed ${tweak}: ${k} ${v.toFixed(1)} cm`);
      const j = r.joints(), a = j.shoulders[0].clone().sub(j.shoulders[1]), b = j.hips[0].clone().sub(j.hips[1]), turn = a.angleTo(b) * D; if (turn > 75) bad.push(`${id} wrings the back ${turn.toFixed(0)} degrees`);
      const high = (j.feet[0].y + j.feet[1].y) / 2 - j.hip.y; if (high > .1) bad.push(`${id} has the boots ${(high * 100).toFixed(0)} cm above the hips`);
    } r.dispose(); }
  assert.deepEqual(bad, []);
});
