import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import { restOn } from '../public/drape.js'; import { limbsOf } from '../public/anatomy.js'; import { figure, cutBones, bonesOf } from '../public/shape.js';
const fig = figure(178, 74), { H, g } = fig, [L] = bonesOf(fig, { leg: .047 * H * g, arm: .034 * H * g, hipW: .052 * H * g, sh: .092 * H * Math.sqrt(g) }), limbs = limbsOf(fig, L), bones = Array.from({ length: 13 }, () => new THREE.Bone());
test('the cloth knows whose limb is whose: trunk, left arm, right arm, left leg, right leg', () => {
  const r = restOn(limbs, H); assert.equal(r.first[0], 0); assert.equal(r.first[5], r.n); assert.equal(r.limb.value.length, r.n * 4);
  for (let i = 1; i < 6; i++) assert.ok(r.first[i] > r.first[i - 1]);
  assert.equal(r.first[2] - r.first[1], r.first[3] - r.first[2]); assert.equal(r.first[4] - r.first[3], r.first[5] - r.first[4]);
});
test('limbs follow their bones, keep their thickness, and the first one points up the hips', () => {
  const r = restOn(limbs, H); r.settle(bones); const before = r.limb.value.map(v => v.clone()), k = r.first[3] * 4;
  bones[2].position.set(.1, .5, 0); bones[2].quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2); r.settle(bones);
  const [a, b] = r.limb.value.slice(k), far = v => Math.hypot(v.x, v.y, v.z); assert.ok(b.z > a.z + .1, 'a thigh lifted forward points forward'); assert.ok(Math.abs((b.y - a.y) - (before[k + 1].z - before[k].z)) < 1e-6, 'it turns exactly as far as its bone'); assert.equal(a.w, before[k].w); assert.ok(far(r.limb.value[k + 2]) - 1 < 1e-6);
  assert.ok(r.limb.value[1].y > r.limb.value[0].y);
});
test('a broader body holds the cloth further out', () => {
  const big = figure(178, 74, { build: 10, waist: 10 }), still = l => { const r = restOn(l, H); r.settle(bones); return r.limb.value; }, a = still(limbs), b = still(limbsOf(big, L)); for (const i of [0, 1, 2, 3]) assert.ok(b[i].w > a[i].w);
});
