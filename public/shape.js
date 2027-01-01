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
  return { H, g, real, s };
}
/* The clothes are cut on a simple set of bones, so every rider's own skeleton is worked out from those. These are measured human ones, as parts of body height
   (de Leva 1996, joint centre to joint centre; shoulder height and neck from standing body measurements): a longer thigh and shin, a shorter upper arm and longer
   forearm, and shoulders that sit higher on the ribs than the cutting body's do. In recordings of people walking the shoulder joints are 29 to 34 parts in a hundred
   over the hips and 21 to 27 apart; ours hung at 26 and 20, which made a long neck, sloping shoulders and arms that seemed to grow out of the back. */
export const HUMAN = { thigh: .2425, shin: .249, torso: .31, sho: .28, up: .162, fore: .154 }, CUT = { thigh: .235, shin: .245, torso: .3, sho: .264, up: .175, fore: .145 };
export const NARROW = .99; // about what people have, and the widest that still leaves every elbow in a grab within what an elbow can do
export const SKULL = .084; // from the root of the neck to the middle of the head
/* How far real joints fold, in degrees from straight: until the calf is pressed against the thigh, as when a hand pulls the boot in, and the forearm the upper arm. Neither goes past straight.
   Every pose and grab is checked against these in test/shape.test.mjs. */
export const LIMITS = { knee: 160, elbow: 150 };
export const cutBones = H => Object.fromEntries(Object.entries(CUT).map(([k, v]) => [k, v * H]));
export const bonesOf = ({ H, s }, R) => { const own = { thigh: s.stride, shin: s.stride, torso: s.back, sho: s.back, up: s.reach, fore: s.reach }; return [Object.fromEntries(Object.entries(HUMAN).map(([k, v]) => [k, v * H * own[k]])), { ...R, arm: R.arm * s.arms, leg: R.leg * s.legs, hipW: R.hipW * s.hips, sh: R.sh * s.shoulders * NARROW }]; };

// The same body in clothes a few sizes up: only the cloth gets wider, and a top longer, and the rider inside stays as they are. `strapped`: something is worn over the top, so it lies flat.
export const baggy = ({ s, ...f }, top, strapped) => { const k = strapped ? 0 : 1; return { ...f, s: { ...s, legs: s.legs * 1.27, cuff: 1.24, arms: s.arms * 1.34, waist: s.waist * (1 + .16 * k), chest: s.chest * (1 + .12 * k), hips: s.hips * 1.08, drop: top ? 1.52 : 1 } }; };

/* The usual fit. The clothes were cut roomy, and on film that read as tubes with no boots. Measured against park footage: the leg is slimmer through the
   shin than the thigh, the cuff sits on top of the boot instead of on the snow, and a jacket ends at the hips so you can see where the legs start. */
export const tailored = ({ s, ...f }, top) => ({ ...f, s: { ...s, legs: s.legs * .87, cuff: .8, hem: .9, arms: s.arms * .9, waist: s.waist * .95, drop: top ? .82 : 1 } });

// Ease belongs to a garment, never to the skeleton. Use one pattern throughout a drag.
export function garmentFit(fig, top, strapped, amount, padded = false, open = false) {
  const regular = tailored(fig, top), roomy = baggy(fig, top, strapped);
  const k = clamp(amount / 10, -1, 1), s = regular.s;
  const tight = { legs: .75 * fig.s.legs, cuff: .69, hem: .88, arms: .77 * fig.s.arms,
    chest: .91 * fig.s.chest, waist: .85 * fig.s.waist, hips: .95 * fig.s.hips, drop: top ? .68 : 1 };
  for (const key of Object.keys(tight)) {
    const end = k < 0 ? tight[key] : (roomy.s[key] ?? 1);
    s[key] = mix(s[key], end, Math.abs(k));
  }
  // Extra room at the sides, with the shoulder joint and the neck left in place.
  if (top) {
    s.width = (strapped ? 0 : .085 * k) + (padded ? .035 : 0);
    s.arms *= padded ? 1.13 - .16 * Math.max(0, k) : 1;
    s.chest *= padded ? 1.055 : 1;
    if (open && padded && k > 0) {
      // Let the extra fabric hang at the sides instead of buckling at the open zipper.
      s.chest = fig.s.chest * (1.055 + .025 * k);
      s.width = .035 + (strapped ? 0 : .03 * k);
    }
  }
  return regular;
}

/* Where the back turns into the arm. Cloth over the shoulder blade and the big muscle under it lies on the ribs and stays there when the arm hangs down, and the
   fold is in the armpit. Shared half and half, as it was cut, the arm dragged the back in with it and left a deep groove from the collar to the waist. */
const yoked = (geo, H) => {
  const P = geo.attributes.position.array, B = geo.attributes.skinIndex.array, W = Float32Array.from(geo.attributes.skinWeight.array, geo.attributes.skinWeight.normalized ? v => v / (2 ** (geo.attributes.skinWeight.array.BYTES_PER_ELEMENT * 8) - 1) : v => v), out = new THREE.BufferGeometry();
  for (let i = 0; i < W.length / 4; i++) {
    const x = Math.abs(P[i * 3]) / H, y = P[i * 3 + 1] / H; if (x > .153 || y < .02) continue;
    let a = 0; for (let j = i * 4; j < i * 4 + 4; j++) if (B[j] > 5 && B[j] < 10) a += W[j]; if (a < .004 || a > .996) continue;
    const k = mix(ease(.05, .15, x), 1, ease(.225, .275, y)), b = 1 + a * (1 - k) / (1 - a);
    for (let j = i * 4; j < i * 4 + 4; j++) W[j] *= B[j] > 5 && B[j] < 10 ? k : b;
  }
  for (const k in geo.attributes) out.setAttribute(k, geo.attributes[k]); out.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); out.setIndex(geo.index); geo.groups.forEach(g => out.addGroup(g.start, g.count, g.materialIndex)); return out;
};

/* Moves every point of a garment, or of the body under it, from the cutting body to the rider's own. A point follows the same bones it hangs on, so where two
   parts meet the change is shared and no seam opens. Sleeves and legs go back to their usual width at the cuff, where the gloves and boots are.
   `A` and `B` are the two sets of bones, `from` and `to` their bind poses. */
export function reshape(geo, { H, s }, A, B, from, to) {
  geo = yoked(geo, H);
  const out = new THREE.BufferGeometry(), at = geo.attributes, n = at.position.count, si = at.skinIndex.array, sw = at.skinWeight.array, per = at.skinWeight.normalized ? 1 / (2 ** (sw.BYTES_PER_ELEMENT * 8) - 1) : 1;
  for (const k in at) out.setAttribute(k, new THREE.BufferAttribute(at[k].array, at[k].itemSize, at[k].normalized)); out.setIndex(new THREE.BufferAttribute(geo.index.array, 1)); geo.groups.forEach(x => out.addGroup(x.start, x.count, x.materialIndex));
  // Every bind pose is only a turn about z and a place, so each bone is four numbers a side.
  const flat = l => Float64Array.from(l.flatMap(({ elements: e }) => [e[0], e[1], e[12], e[13]])), F = flat(from), T = flat(to), long = { spine: B.torso / A.torso, thigh: B.thigh / A.thigh, shin: B.shin / A.shin, up: B.up / A.up, fore: B.fore / A.fore }, lift = B.sho - A.sho * long.spine;
  let u = 1, v = 1, t = 1, up = 0; // how much wider, longer and deeper things get at a point of bone b, and how far they rise
  const limb = (k, x, z, l) => { u = t = 1 + (k - 1) * Math.min(1, .055 * H / (Math.hypot(x, z) || 1)); v = l; }; // loose folds far from the arm move no further than the sleeve itself
  const scale = (b, x, y, z) => { up = 0;
    if (b === 0) { u = s.hips; v = s.drop && y < 0 ? s.drop : 1; t = mix(1, s.hips, .8); }
    else if (b === 1) { const far = Math.abs(x) / H; u = 1 + (s.shoulders * NARROW - 1) * ease(.045, .1, far); u += (s.width || 0) * (1 - ease(.65, .92, y / A.torso)); v = long.spine; t = mix(s.chest, 1, ease(.82, 1, y / A.torso)); up = lift * ease(.03, .1, far) * ease(.55, .85, y / A.torso); }
    else if (b === 10) { u = t = s.waist; v = long.spine; } else if (b === 11) { u = mix(s.waist, s.shoulders, .5); v = long.spine; t = mix(s.waist, s.chest, .5); }
    else if (b < 4) { u = t = s.legs; v = long.thigh; } else if (b < 6) { u = t = mix(s.legs, s.cuff || 1, ease(.45, .95, -y / A.shin)); v = long.shin * (1 - (1 - (s.hem || 1)) * ease(.4, 1, -y / A.shin)); }
    else if (b < 8) limb(mix(1, s.arms, ease(.1, .6, -y / A.up)), x, z, long.up); else if (b < 10) limb(mix(s.arms, 1, ease(.5, .95, -y / A.fore)), x, z, long.fore);
    else u = v = t = s.head;
    if (b < 2 || b === 10 || b === 11) u = 1 + (u - 1) * Math.min(1, .115 * H / Math.max(1e-6, Math.abs(x))); }; // past the shoulder joint everything just moves along with it
  const pos = new Float32Array(n * 3), dpos = at.dpos && new Float32Array(n * 3), normal = new Float32Array(n * 3), dnor = at.dnor && new Float32Array(n * 3);
  const put = (i, x, y, z, nx, ny, nz, P, D) => {
    let X = 0, Y = 0, Z = 0, NX = 0, NY = 0, NZ = 0;
    for (let j = i * 4; j < i * 4 + 4; j++) { const w = sw[j] * per; if (!w) continue; const b = si[j], k = b * 4, c = F[k], d = F[k + 1], C = T[k], S = T[k + 1], ax = x - F[k + 2], ay = y - F[k + 3], lx = c * ax + d * ay, ly = c * ay - d * ax;
      scale(b, lx, ly, z); const qx = lx * u, qy = ly * v + up; X += w * (C * qx - S * qy + T[k + 2]); Y += w * (S * qx + C * qy + T[k + 3]); Z += w * z * t;
      const mx = (c * nx + d * ny) / u, my = (c * ny - d * nx) / v, mz = nz / t, l = w / (Math.sqrt(mx * mx + my * my + mz * mz) || 1); NX += l * (C * mx - S * my); NY += l * (S * mx + C * my); NZ += l * mz; }
    const l = 1 / (Math.sqrt(NX * NX + NY * NY + NZ * NZ) || 1); i *= 3; P[i] = X; P[i + 1] = Y; P[i + 2] = Z; D[i] = NX * l; D[i + 1] = NY * l; D[i + 2] = NZ * l; };
  const p = at.position.array, q = at.normal, d = at.dpos?.array, e = at.dnor;
  for (let i = 0; i < n; i++) { const k = i * 3; put(i, p[k], p[k + 1], p[k + 2], q.getX(i), q.getY(i), q.getZ(i), pos, normal);
    if (dpos) { put(i, p[k] + d[k], p[k + 1] + d[k + 1], p[k + 2] + d[k + 2], e.getX(i), e.getY(i), e.getZ(i), dpos, dnor); dpos[k] -= pos[k]; dpos[k + 1] -= pos[k + 1]; dpos[k + 2] -= pos[k + 2]; } }
  const set = (k, a) => out.setAttribute(k, new THREE.BufferAttribute(a, 3)); set('position', pos); set('normal', normal);
  if (dpos) { set('dpos', dpos); const four = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) four[i * 4 + k] = Math.round(dnor[i * 3 + k] * 127); out.setAttribute('dnor', new THREE.BufferAttribute(four, 4, true)); }
  return out;
}
