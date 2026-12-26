/* Gloves and mittens. Every hand hangs from the wrist with its fingers pointing down, its thumb forward and its palm turned in to the body,
   curled the way a relaxed hand curls, or closed when it holds a pole. Sizes are in body heights. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { of } from './stuff.js';
import { V, clamp, mix, ease, put, sheet, join, lump } from './kit.js';
const TAU = Math.PI * 2, shade = (c, k) => new THREE.Color(c).multiplyScalar(k), pale = c => { const o = new THREE.Color(c); return o.r + o.g + o.b > .9; };

// A smooth run through rows of numbers, v going 0 to 1.
const along = (cut, v) => { const x = v * (cut.length - 1), i = Math.min(cut.length - 2, Math.floor(x)), f = x - i, p = [cut[Math.max(0, i - 1)], cut[i], cut[i + 1], cut[Math.min(cut.length - 1, i + 2)]]; return p[1].map((n, k) => n + .5 * f * (p[2][k] - p[0][k] + f * (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k] + f * (3 * (p[1][k] - p[2][k]) + p[3][k] - p[0][k])))); };
// The body of a hand from rows of [height, half width, half thickness, how far forward]. `rough` pushes the surface in and out.
const hull = (cut, sq = 2.6, rough = () => 1, nu = 22, nv = 26) => sheet(nu, nv, (u, v) => { const a = u * TAU, [y, w, t, z] = along(cut, v), c = Math.cos(a), n = Math.sin(a), k = (Math.abs(c) ** sq + Math.abs(n) ** sq) ** (-1 / sq) * rough(a, v, y); return [n * k * t, y, c * k * w + z]; }, true);
// A finger along points, with a round tip. `pads` swells it between the joints, the way a stitched glove finger does.
function finger(points, R, pads = 0, nu = 10, nv = 15) {
  const curve = new THREE.CatmullRomCurve3(points), long = curve.getLength(), ref = V(0, 0, 1), t = V(), a = V(), b = V();
  const rows = Array.from({ length: nv + 1 }, (_, i) => { const v = i / nv, s = v > .72 ? .72 + .28 * Math.sin((v - .72) / .28 * Math.PI / 2) : v, left = (1 - s) * long, r = R * (1 + pads * Math.cos(s * points.length * 5.2)) * mix(1.06, .92, s) * (left < R ? Math.sqrt(Math.max(0, 1 - (1 - left / R) ** 2)) : 1);
    curve.getPointAt(s, a); curve.getTangentAt(s, t); const side = V().crossVectors(t, ref).normalize(), up = V().crossVectors(side, t).normalize(); return { p: a.clone(), side, up, r }; });
  return sheet(nu, nv, (u, v) => { const { p, side, up, r } = rows[Math.round(v * nv)], c = Math.cos(u * TAU), n = Math.sin(u * TAU); b.copy(p).addScaledVector(side, c * r).addScaledVector(up, n * r); return [b.x, b.y, b.z]; }, false);
}
// Where a finger goes: knuckle at y, z, then three bones that fold toward the palm.
const reach = (s, y, z, long, close, spread = 0) => { const pts = [V(0, y + .012, z), V(0, y, z)], bend = close ? [1.05, 1.5, 1.05] : [.3, .5, .42]; let a = 0, x = 0; [.44, .32, .24].forEach((l, i) => { a += bend[i]; x += Math.sin(a) * long * l; y -= Math.cos(a) * long * l; z += spread * long * l; pts.push(V(-s * x, y, z)); }); return pts; };
const thumbAt = (s, close, k = 1) => close ? [V(0, -.01, .016), V(-s * .004, -.024, .029 * k), V(-s * .015, -.038, .028 * k), V(-s * .024, -.044, .018 * k)] : [V(0, -.008, .016), V(-s * .003, -.021, .031 * k), V(-s * .008, -.036, .039 * k), V(-s * .013, -.048, .04 * k)];
const FINGERS = [[.0195, .041, .05], [.0066, .046, .01], [-.0062, .043, -.03], [-.0185, .034, -.08]]; // across the palm, how long, how far it spreads

// A five finger glove: `k` how padded, `y` where the knuckles are.
function five(s, close, tone, { k = 1, pads = .05, tips, palm, hide = 'suede' } = {}) {
  const parts = [[hull([[.034, .0205 * k, .0185 * k, 0], [.022, .021 * k, .0185 * k, 0], [.01, .0205 * k, .0165 * k, 0], [-.004, .0235 * k, .0165 * k, .0005], [-.02, .0265 * k, .0165 * k, .001], [-.036, .0262 * k, .0142 * k, .001], [-.046, .0245 * k, .0118 * k, .0008], [-.054, .021 * k, .0088 * k, .0005], [-.059, .014 * k, .004 * k, .0002], [-.06, .001, .001, 0]], 2.9, () => 1, 20, 18), tone]];
  FINGERS.forEach(([z, l, spread], i) => parts.push([finger(reach(s, -.043, z * k, l * (.92 + .08 * k), close, spread), (i === 3 ? .0075 : .0083) * k, pads), tips && i < 2 ? tips : tone]));
  parts.push([finger(thumbAt(s, close, k), .0092 * k, pads), tone]);
  if (palm) parts.push([of(hide, put(lump(.008, .045, .043 * k, 4, 14), -s * .0135 * k, -.024, .001)), palm]);
  return parts;
}
const strap = (tone, y = .004, r = .0218, w = 1.7, k = .0034) => [of('webbing', put(new THREE.TorusGeometry(r, k, 6, 20), 0, y, 0, Math.PI / 2, 0, 0, .9, 1.05, w)), tone];
const tab = (s, tone, y = .004, x = .0215) => [put(lump(.004, .011, .02, 5, 10), s * x, y, 0), tone]; // the pull tab on the strap
// A wide cuff that goes over the sleeve, with a rolled edge.
const flare = (tone, edge, low, high, r0, r1, rough = () => 0) => [[sheet(26, 10, (u, v) => { const a = u * TAU, r = mix(r0, r1, ease(v)) + rough(a, v), inn = v > .92 ? .93 : 1; return [Math.sin(a) * r * .97 * inn, mix(low, high, Math.min(1, v * 1.04)), Math.cos(a) * r * 1.05 * inn]; }, false), tone], [put(new THREE.TorusGeometry(r1, .0032, 6, 26), 0, high, 0, Math.PI / 2, 0, 0, .97, 1.05, 1.3), edge]];
const MITT = [[.034, .021, .021, 0], [.024, .0222, .0215, 0], [.012, .0215, .0195, 0], [0, .0245, .021, .001], [-.018, .029, .0225, .002], [-.036, .0305, .0225, .005], [-.052, .0285, .0205, .009], [-.066, .0225, .016, .013], [-.074, .012, .009, .0155], [-.076, .001, .001, .016]];
const mittThumb = (s, tone, k = 1) => [put(new THREE.SphereGeometry(1, 14, 12), s * .013, -.024, .036 * k, -.5, 0, s * -.12, .0125 * k, .0265 * k, .0135 * k), tone];

const HANDS = {
  mitts: (s, close, c, trim) => [[hull(MITT, 2.6, (a, v) => 1 + .035 * Math.sin(v * 38) * clamp(1 - Math.abs(v - .55) * 3.4)), c], mittThumb(s, c), strap(trim)],
  puffy(s, close, c, trim) { // fat with down, stitched across
    const cut = MITT.map(([y, w, t, z]) => [y < 0 ? y * 1.12 : y, w * (y < .01 ? 1.24 : 1.05), t * (y < .01 ? 1.42 : 1.05), z]), roll = y => 1 - .13 * Math.abs(Math.cos((y + .01) / .024 * Math.PI)) ** 6 * ease((.004 - y) / .006) * ease((y + .083) / .01);
    return [[hull(cut, 2.3, (a, v, y) => roll(y), 24, 44), c], [put(new THREE.SphereGeometry(1, 16, 14), s * .008, -.027, .046, -.55, 0, s * -.12, .0165, .031, .0175), c], strap(trim, -.003, .0255, 1.6), tab(s, trim, -.003, .0265)];
  },
  trigger(s, close, c, trim) { // one finger free, the rest together
    const cut = MITT.map(([y, w, t, z]) => y < -.012 ? [y * .98, w * .74, t * .98, z * .4 - .0085] : [y, w, t, z]);
    return [[hull(cut, 2.6, (a, v) => 1 + .03 * Math.sin(v * 34) * clamp(1 - Math.abs(v - .6) * 3)), c], [finger(reach(s, -.034, .021, .046, close, .12), .0102, .05), trim], [finger(thumbAt(s, close, 1.12), .0112, .05), c], [put(lump(.006, .02, .034, 5, 12), s * .0205, -.026, -.002), shade(trim, .8)], strap(trim), tab(s, trim)];
  },
  gloves: (s, close, c, trim) => [...five(s, close, c, { k: 1.1, pads: .08, palm: trim }), [put(lump(.007, .016, .046, 5, 14), s * .0165, -.037, .001), trim], ...[.0195, .0066, -.0062, -.0185].map(z => [put(lump(.006, .012, .0098, 4, 8), s * .0085, -.056, z * 1.1), trim]), strap(trim, .003, .0215), tab(s, trim, .003)],
  pipe: (s, close, c, trim) => [...five(s, close, c, { k: .93, pads: .02, tips: trim, palm: shade(c, .7) }), [put(new THREE.TorusGeometry(.0185, .0026, 6, 20), 0, .008, 0, Math.PI / 2, 0, 0, .92, 1.05, 2.4), trim], [put(lump(.003, .01, .014, 6, 10), s * .0152, -.018, 0), trim]],
  work(s, close, c, trim) { // leather with a knitted wrist
    const seam = shade(c, .62), rib = sheet(60, 6, (u, v) => { const a = u * TAU, r = .0218 + .0011 * Math.sin(a * 20) + .0012 * Math.sin(v * Math.PI); return [Math.sin(a) * r * .92, mix(.002, .034, v), Math.cos(a) * r * 1.05]; }, false);
    return [...five(s, close, c, { k: 1.06, pads: .03, palm: shade(c, .78), hide: 'leather' }), [of('knit', rib), trim], ...[.0135, .0002, -.0127].map(z => [put(new THREE.CapsuleGeometry(.0009, .026, 2, 5), s * .0172, -.026, z), seam]), [put(new THREE.TorusGeometry(.0215, .0016, 5, 20), 0, .001, 0, Math.PI / 2, 0, 0, .92, 1.05, 1.4), seam]];
  },
  gauntlet: (s, close, c, trim) => [...five(s, close, c, { k: 1.12, pads: .08, palm: trim }), [put(lump(.007, .02, .046, 5, 14), s * .0168, -.034, .001), shade(c, .72)], strap(trim, .002, .0228), tab(s, trim, .002, .0235)],
  bones(s, close, c, trim) { // a skeleton's hand printed on the back
    const bone = '#eceae2', parts = five(s, close, c, { k: .98, pads: 0 });
    FINGERS.forEach(([z, l, spread]) => { const p = reach(s, -.043, z * .98, l, close, spread), out = i => { const t = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(); return p[i].clone().add(V(s * -t.y, s * t.x, 0).normalize().multiplyScalar(.0069)); };
      for (let i = 1; i < 4; i++) { const a = out(i), b = out(i + 1), m = a.clone().lerp(b, .5), d = b.clone().sub(a), len = d.length(), g = new THREE.CapsuleGeometry(.0024, len * .52, 3, 6); g.scale(1, 1, 1.25); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(m.x, m.y, m.z); parts.push([g, bone]); }
      parts.push([put(new THREE.CapsuleGeometry(.0022, .02, 3, 6), s * .0147, -.025, z * .84, z * -8, 0, 0, .7), bone]); });
    return [...parts, strap(trim, .006, .0195, 1.6, .0028)];
  },
  paws(s, close, c, trim) { // a big furry bear's paw
    const fur = (a, v, y) => 1.2 + .05 * Math.sin(a * 9 + y * 420) * Math.sin(y * 520 + a * 4), cut = MITT.map(([y, w, t, z]) => [y, w * 1.02, t * 1.1, z]);
    const parts = [[hull(cut, 2.2, fur, 40, 44), c], [put(new THREE.SphereGeometry(1, 14, 12), s * .008, -.025, .044, -.5, 0, s * -.12, .016, .028, .0165), c], [put(lump(.008, .03, .036, 2.4, 14), -s * .0265, -.03, .003), trim]];
    [-.02, -.0045, .011, .0255].forEach((z, i) => { const y = -.06 - [0, .01, .009, 0][i]; parts.push([put(new THREE.SphereGeometry(1, 8, 7), -s * .0225, y + .008, z, 0, 0, 0, .005, .0062, .0055), trim], [put(new THREE.ConeGeometry(.0042, .017, 7), -s * .009, y - .012, z, 0, 0, s * -(Math.PI - .5)), '#efe9da']); });
    return parts;
  },
  bare: (s, close, c, trim, look) => five(s, close, look.skin, { k: .84, pads: .02 })
};
// Wide cuffs that swallow the end of the sleeve. They ride on the forearm, so they stay straight when the wrist bends.
const CUFFS = {
  puffy: (c, trim) => flare(c, trim, -.012, .05, .031, .0555, (a, v) => .005 * Math.abs(Math.sin(v * Math.PI * 2))),
  gauntlet: (c, trim) => flare(c, trim, -.012, .066, .035, .06, (a, v) => .0014 * Math.sin(a * 6) * v),
  paws: c => flare(c, c, -.014, .04, .031, .052, (a, v) => .0022 * Math.sin(a * 11 + v * 30) * Math.sin(a * 5 - v * 20))
};
const tones = look => { const c = look.mitts; return [c, look.cuffs || (pale(c) ? shade(c, .45) : look.hands === 'mitts' || !look.hands ? '#0f1112' : pale(look.ink || '#ffffff') ? look.ink : '#d8d6cf')]; };
const MADE = { mitts: 'nylon', puffy: 'nylon', trigger: 'leather', gloves: 'nylon', pipe: 'knit', work: 'leather', gauntlet: 'nylon', bones: 'knit', paws: 'fleece', bare: 'skin' };
export const cuff = (H, look) => CUFFS[look.hands] ? join(CUFFS[look.hands](...tones(look)), MADE[look.hands]).scale(H, H, H) : null;
export const PAIRS = Object.keys(HANDS);
// One hand. side is 1 for the rider's left, `close` when it holds a pole.
export function mitt(H, side, look, close) {
  const [c, trim] = tones(look);
  return join((HANDS[look.hands] || HANDS.mitts)(side, close, c, trim, look), MADE[look.hands] || 'nylon').scale(H, H, H);
}
