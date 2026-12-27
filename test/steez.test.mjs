import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../public/vendor/three-0.170.0.module.min.js';
import { makeRider } from '../public/rider.js';
import { take, TRICKS, height } from '../public/steez.js';

for (const id in TRICKS) {
  const run = take(id), r = makeRider({ sport: run.sport, poles: run.sport === 'ski' });
  test(`${id}: about two seconds of air and a landing on the slope`, () => {
    assert.ok(run.air > 1.7 && run.air < 2.4, 'air ' + run.air); const [z, y] = run.place(run.land); assert.ok(Math.abs(y - height(z)) < .1); assert.ok(z > 19 && z < 34, 'lands at ' + z);
  });
  test(`${id}: nothing snaps from one frame to the next`, () => {
    const at = t => { run.show(r, t); r.root.updateMatrixWorld(true); r.cloth(1 / 120); /* as the game draws it: arms take a moment to get round the legs */ const j = r.joints(), base = r.root.position; return [j.neck, j.hip, ...j.hands, ...j.knees, ...j.feet].map(v => new Vector3().copy(v).applyMatrix4(r.body.matrixWorld).sub(base)); };
    const dt = 1 / 120, worst = { a: 0 }; let p = at(.2), v = null;
    for (let t = .2 + dt; t < run.end; t += dt) { const n = at(t), w = n.map((x, i) => x.clone().sub(p[i]).divideScalar(dt)); if (v) w.forEach((x, i) => { const a = x.clone().sub(v[i]).length() ; if (a > worst.a) Object.assign(worst, { a, t: +(t - run.lip).toFixed(2), l: +(t - run.land).toFixed(2), i }); }); p = n; v = w; }
    assert.ok(worst.a < 4, JSON.stringify(worst));
  });
}
