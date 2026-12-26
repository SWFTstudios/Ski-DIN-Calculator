/* Body shapes. The rider's clothes are cut for one body per height and build; this stretches them, bone by bone, onto the shape someone picked in Gear.
   Every setting runs from -10 to 10 and 0 is the body the clothes were cut for. The names live in wardrobe.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* The numbers a body is drawn from: height H in metres, build g (1 is average) and how much each part differs from the usual one. Height and build come from
   the Ski setup until they are picked here. The ride itself never looks at any of this. */
export function figure(cm, kg, body) {
  const b = body || {}, k = (n, most) => 1 + clamp((b[n] || 0) / 10, -1, 1) * most, real = clamp(cm, 90, 215) / 100, own = clamp(Math.sqrt(kg / (real * real) / 23), .84, 1.4);
  const H = b.tall === undefined ? real : 1.75 + clamp(b.tall, -10, 10) * .025, g = b.build === undefined ? own : 1 + clamp(b.build, -10, 10) * (b.build < 0 ? .016 : .034);
  const s = { shoulders: k('shoulders', .13), chest: k('chest', .16), waist: k('waist', .15), hips: k('hips', .13), arms: k('arms', .22), legs: k('legs', .17), reach: k('reach', .06), stride: k('stride', .06), back: k('stride', -.05), head: k('head', .1) };
  return { H, g, real, s, changed: Object.values(s).some(v => v !== 1) };
}
// The bones of that body, from the ones the clothes were cut for.
export const bonesOf = ({ s }, L, R) => [{ thigh: L.thigh * s.stride, shin: L.shin * s.stride, torso: L.torso * s.back, up: L.up * s.reach, fore: L.fore * s.reach }, { ...R, arm: R.arm * s.arms, leg: R.leg * s.legs, hipW: R.hipW * s.hips, sh: R.sh * s.shoulders }];

/* Moves every point of a garment from the old body to the new one. A point follows the same bones it hangs on, so where two parts meet the change is shared
   and no seam opens. Sleeves and legs go back to their usual width at the cuff, where the gloves and boots are. `from` and `to` are the bones' bind poses. */
export function reshape(geo, { H, s }, L, from, to) {
  const out = new THREE.BufferGeometry(), at = geo.attributes, n = at.position.count, si = at.skinIndex, sw = at.skinWeight, back = from.map(m => m.clone().invert());
  for (const k in at) out.setAttribute(k, at[k].isInterleavedBufferAttribute ? at[k].clone() : new THREE.BufferAttribute(at[k].array, at[k].itemSize, at[k].normalized)); out.setIndex(new THREE.BufferAttribute(geo.index.array, 1)); geo.groups.forEach(x => out.addGroup(x.start, x.count, x.materialIndex));
  // How wide, long and deep things get at a point p, seen from bone b.
  const wide = [1, 1, 1], limb = (k, p, long) => { wide[0] = wide[2] = 1 + (k - 1) * Math.min(1, .055 * H / Math.hypot(p.x, p.z)); wide[1] = long; } /* loose folds far from the arm move no further than the sleeve itself */, round = (k, long) => { wide[0] = wide[2] = k; wide[1] = long; }, scale = (b, p) => {
    if (b === 0) { wide[0] = s.hips; wide[1] = 1; wide[2] = mix(1, s.hips, .8); }
    else if (b === 1) { wide[0] = 1 + (s.shoulders - 1) * ease(.025, .1, Math.abs(p.x) / H); wide[1] = s.back; wide[2] = mix(s.chest, 1, ease(.82, 1, p.y / L.torso)); }
    else if (b === 10) round(s.waist, s.back); else if (b === 11) { wide[0] = mix(s.waist, s.shoulders, .5); wide[1] = s.back; wide[2] = mix(s.waist, s.chest, .5); }
    else if (b < 4) round(s.legs, s.stride); else if (b < 6) round(mix(s.legs, 1, ease(.45, .95, -p.y / L.shin)), s.stride);
    else if (b < 8) limb(mix(1, s.arms, ease(.1, .6, -p.y / L.up)), p, s.reach); else if (b < 10) limb(mix(s.arms, 1, ease(.5, .95, -p.y / L.fore)), p, s.reach);
    else round(s.head, s.head);
    if (b < 2 || b === 10 || b === 11) wide[0] = 1 + (wide[0] - 1) * Math.min(1, .115 * H / Math.max(1e-6, Math.abs(p.x))); // past the shoulder joint everything just moves along with it
    return wide; };
  const p = new THREE.Vector3(), q = new THREE.Vector3(), sum = new THREE.Vector3(), turn = new THREE.Vector3(), nor = new THREE.Vector3(), pos = new Float32Array(n * 3), dpos = at.dpos && new Float32Array(n * 3), normal = new Float32Array(n * 3), dnor = at.dnor && new Float32Array(n * 3);
  // One point, and the way its surface faces there
  const put = (i, x, y, z, a, N, D) => {
    sum.set(0, 0, 0); turn.set(0, 0, 0); nor.fromBufferAttribute(N, i);
    for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (!w) continue; const b = si.getComponent(i, j); q.set(x, y, z).applyMatrix4(back[b]); const [u, v, t] = scale(b, q); sum.addScaledVector(q.set(q.x * u, q.y * v, q.z * t).applyMatrix4(to[b]), w); q.copy(nor).transformDirection(back[b]); turn.addScaledVector(q.set(q.x / u, q.y / v, q.z / t).transformDirection(to[b]), w); }
    sum.toArray(a, i * 3); turn.normalize().toArray(D, i * 3); };
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(at.position, i); put(i, p.x, p.y, p.z, pos, at.normal, normal);
    if (dpos) { const d = at.dpos; put(i, p.x + d.getX(i), p.y + d.getY(i), p.z + d.getZ(i), dpos, at.dnor, dnor); for (let k = i * 3; k < i * 3 + 3; k++) dpos[k] -= pos[k]; }
  }
  const set = (k, a) => out.setAttribute(k, new THREE.BufferAttribute(a, 3)); set('position', pos); set('normal', normal);
  if (dpos) { set('dpos', dpos); const four = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) four[i * 4 + k] = Math.round(dnor[i * 3 + k] * 127); out.setAttribute('dnor', new THREE.BufferAttribute(four, 4, true)); }
  return out;
}
