/* The rider's anatomy: the bones and the muscles that lie on them. Each muscle is a belly between the place on one bone where it starts and the place on another
   where it ends, sometimes bent round a point on the way. The skin is lifted over every belly (`fieldAt`, used by anatomy.js), and as the joints move each muscle's
   length is measured again (`tensed`): a muscle that gets shorter keeps its volume, so it gets thicker, and one that is pulled long gets thinner.
   Places are in parts of body height on the figure the clothes are cut on (hips at 0, legs 0.2 rad apart, arms 0.85 rad from the body), left side, z forward.
   The muscles are placed by hand from textbook anatomy (where each starts and ends, which joints it crosses); the shapes are our own and copy no model. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { CUT } from './shape.js';

const SPLAY = .2, ARM = .85, P = 0, C = 1, T = 2, S = 4, U = 6, F = 8, B = 10, HEAD = 12;
const limb = (from, a, len) => { const d = [Math.sin(a), -Math.cos(a)], o = [Math.cos(a), Math.sin(a)]; return (t, th, r) => [from[0] + d[0] * t * len + o[0] * Math.cos(th) * r, from[1] + d[1] * t * len + o[1] * Math.cos(th) * r, Math.sin(th) * r]; };
const HIP = [.052, 0], KNEE = [HIP[0] + Math.sin(SPLAY) * CUT.thigh, -Math.cos(SPLAY) * CUT.thigh], SHO = [.112, CUT.sho], ELB = [SHO[0] + Math.sin(ARM) * CUT.up, SHO[1] - Math.cos(ARM) * CUT.up];
// A place on a limb: how far along it (0 to 1), which way round (0 outside, a quarter turn the front, half a turn the inside) and how far from the bone.
const th = limb(HIP, SPLAY, CUT.thigh), sh = limb(KNEE, SPLAY, CUT.shin), up = limb(SHO, ARM, CUT.up), fo = limb(ELB, ARM, CUT.fore);
const RED = '#a5443c', DEEP = '#8e3a36', WARM = '#b5523f';
/* name, colour, belly radius, where the belly is thickest along its length, how wide it lies on the skin, then its path as [bone, place] pairs. */
const M = (name, tint, r, peak, wide, ...path) => ({ name, tint, r, peak, wide, path });
export const MUSCLES = [
  // the thigh: four heads of the quadriceps in front, the hamstrings behind, the adductors inside
  M('rectus femoris', RED, .021, .45, 1.2, [P, th(-.06, 1.45, .04)], [T, th(.5, 1.5, .037)], [S, sh(.07, 1.57, .024)]),
  M('vastus lateralis', WARM, .021, .55, 1.15, [T, th(.12, .45, .04)], [T, th(.6, .6, .04)], [S, sh(.05, 1.25, .025)]),
  M('vastus medialis', WARM, .018, .72, 1.1, [T, th(.4, 2.45, .034)], [T, th(.8, 2.2, .034)], [S, sh(.05, 1.95, .023)]),
  M('adductors', DEEP, .023, .4, 1.3, [P, [.014, -.035, .005]], [T, th(.35, 3.1, .034)], [T, th(.8, 3.1, .026)]),
  M('gluteus medius', WARM, .02, .5, 1.3, [P, [.078, .06, .005]], [T, th(.1, .0, .046)]),
  M('gluteus maximus', RED, .036, .5, 1.2, [P, [.02, .03, -.04]], [P, [.058, -.025, -.068]], [T, th(.3, -.9, .044)]),
  M('biceps femoris', RED, .02, .5, 1.15, [P, [.048, -.045, -.045]], [T, th(.55, -1.2, .04)], [S, sh(.07, -.5, .027)]),
  M('semitendinosus', DEEP, .019, .45, 1.15, [P, [.032, -.05, -.04]], [T, th(.55, -2.05, .038)], [S, sh(.08, -2.5, .025)]),
  // the shin: the two heads of the calf, the flat muscle under them, and the muscle beside the shin bone
  M('gastrocnemius, outer head', RED, .019, .36, 1.15, [T, th(.95, -1.15, .028)], [S, sh(.26, -1.1, .034)], [S, sh(.98, -1.57, .018)]),
  M('gastrocnemius, inner head', RED, .021, .4, 1.15, [T, th(.95, -2.0, .028)], [S, sh(.3, -2.05, .034)], [S, sh(.98, -1.57, .018)]),
  M('soleus', DEEP, .015, .55, 1.4, [S, sh(.16, -1.57, .026)], [S, sh(.55, -1.57, .028)], [S, sh(.94, -1.57, .019)]),
  M('tibialis anterior', WARM, .013, .35, 1.1, [S, sh(.08, 1.0, .025)], [S, sh(.35, 1.05, .027)], [S, sh(.95, 1.7, .017)]),
  M('peroneus', DEEP, .01, .4, 1.1, [S, sh(.1, .1, .027)], [S, sh(.5, -.05, .026)], [S, sh(.95, -.35, .018)]),
  // the shoulder and arm
  M('deltoid, front', RED, .02, .45, 1.15, [C, [.082, CUT.sho + .012, .026]], [U, up(.12, .75, .032)], [U, up(.44, .45, .026)]),
  M('deltoid, middle', WARM, .023, .42, 1.15, [C, [.112, CUT.sho + .03, 0]], [U, up(.12, .1, .037)], [U, up(.47, .1, .027)]),
  M('deltoid, back', RED, .019, .45, 1.15, [C, [.088, CUT.sho + .012, -.03]], [U, up(.12, -.75, .032)], [U, up(.44, -.45, .026)]),
  M('biceps', RED, .019, .55, 1.1, [C, [.1, CUT.sho + .004, .022]], [U, up(.55, 1.5, .023)], [F, fo(.13, 1.6, .018)]),
  M('triceps', DEEP, .02, .45, 1.2, [C, [.098, CUT.sho - .012, -.026]], [U, up(.5, -1.7, .025)], [F, fo(-.04, -1.57, .021)]),
  M('brachioradialis', WARM, .013, .4, 1.1, [U, up(.68, .75, .022)], [F, fo(.2, .7, .024)], [F, fo(.9, .9, .014)]),
  M('forearm extensors', DEEP, .013, .35, 1.2, [U, up(.95, .0, .024)], [F, fo(.25, -.15, .024)], [F, fo(.9, -.3, .014)]),
  M('forearm flexors', RED, .015, .35, 1.25, [U, up(.95, 3.0, .022)], [F, fo(.25, 2.9, .023)], [F, fo(.9, 2.6, .014)]),
  // the trunk, front
  M('pectoralis major', RED, .03, .45, 1.25, [C, [.012, .212, .05]], [C, [.06, .218, .052]], [U, up(.3, 1.2, .024)]),
  M('rectus abdominis', WARM, .021, .5, 1.05, [P, [.022, -.02, .05]], [B, [.025, .07, .053]], [C, [.03, .168, .05]]),
  M('external oblique', DEEP, .022, .5, 1.2, [P, [.074, .03, .03]], [B, [.078, .09, .034]], [C, [.082, .155, .036]]),
  // the trunk, back
  M('trapezius, upper', WARM, .017, .5, 1.3, [HEAD, [.012, .335, -.03]], [C, [.05, .295, -.03]], [C, [.1, CUT.sho + .022, -.012]]),
  M('trapezius, lower', DEEP, .024, .55, 1.3, [C, [.012, .16, -.045]], [C, [.045, .23, -.048]], [C, [.092, CUT.sho + .008, -.03]]),
  M('latissimus dorsi', RED, .03, .55, 1.3, [P, [.016, .04, -.045]], [C, [.078, .16, -.042]], [U, up(.25, -2.3, .024)]),
  M('erector spinae', WARM, .016, .4, 1.1, [P, [.02, -.01, -.045]], [B, [.022, .08, -.04]], [C, [.022, .2, -.048]]),
  M('infraspinatus', WARM, .021, .5, 1.2, [C, [.03, .2, -.052]], [C, [.07, .225, -.052]], [U, up(.1, -1.2, .03)]),
];
export const COUNT = MUSCLES.length; // the right side's muscles are numbered after the left's
const CUTS = { 'rectus abdominis': [.34, .52, .7] }; // the bands across the stomach muscle

// Every muscle as a smooth line of places: along it, how thick the belly is there.
const STEPS = 12, belly = (m, t) => { const u = t ** (Math.log(.5) / Math.log(m.peak)); let b = Math.sin(Math.PI * u) ** .85; for (const c of CUTS[m.name] || []) b *= 1 - .3 * Math.exp(-(((t - c) / .03) ** 2)); return b; };
const LINES = MUSCLES.map(m => { const [a, v, b] = m.path.length === 3 ? m.path.map(p => p[1]) : [m.path[0][1], null, m.path[1][1]], pts = [];
  for (let i = 0; i <= STEPS; i++) { const t = i / STEPS, k = v ? [(1 - t) * (1 - t), 2 * t * (1 - t), t * t] : [1 - t, 0, t], c = v ? [0, 1, 2].map(j => 2 * v[j] - (a[j] + b[j]) / 2) : a; pts.push([0, 1, 2].map(j => k[0] * a[j] + k[1] * c[j] + k[2] * b[j])); }
  return pts; });

/* Which muscles lie under a point of skin, and how far each lifts it. The point and the way its skin faces are the left side's (x not below 0).
   Returns up to four [muscle, lift] pairs, the lift in parts of body height for a belly at its resting thickness. */
export function fieldAt(x, y, z, nx, ny, nz, out = []) {
  out.length = 0;
  for (let m = 0; m < COUNT; m++) { const mu = MUSCLES[m], L = LINES[m]; let best = 0;
    for (let i = 0; i < STEPS; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], u = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
      const qx = px - dx * u, qy = py - dy * u, qz = pz - dz * u, over = qx * nx + qy * ny + qz * nz, q2 = qx * qx + qy * qy + qz * qz; if (q2 > .0064) continue;
      const bl = belly(mu, (i + u) / STEPS), R = mu.r * (.3 + .7 * bl), side = Math.sqrt(Math.max(0, q2 - over * over)) / (mu.wide * R), deep = over < -R ? 0 : over > 3.2 * R ? 0 : over > 2 * R ? 1 - (over - 2 * R) / (1.2 * R) : 1;
      const w = bl * Math.exp(-side * side) * deep; if (w > best) best = w; }
    if (best > .04) out.push([m, best * mu.r]); }
  out.sort((a, b) => b[1] - a[1]); out.length = Math.min(out.length, 4); return out;
}

/* How much thicker or thinner each muscle is than at rest, from where the bones are now. `bind` is the skeleton's resting pose (one matrix a bone) on the body
   the muscles were placed on, `rest` the same for this rider, `bones` the rider's bones. Returns a function that fills `tone` (two numbers a muscle pair: left, then right). */
export function tensed(H, bind, rest, bones, tone) {
  const inv = bind.map(m => m.clone().invert()), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const mirror = b => b > 1 && b < 10 ? b + 1 : b, ends = [], at0 = rest.map(m => { const o = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; m.decompose(o.p, o.q, s); return o; });
  for (const side of [1, -1]) for (const mu of MUSCLES) ends.push(mu.path.map(([b, c]) => { const n = side > 0 ? b : mirror(b); return { n, at: new THREE.Vector3(c[0] * side * H, c[1] * H, c[2] * H).applyMatrix4(inv[n]) }; }));
  const long = (e, place) => { let l = 0; for (let i = 0; i < e.length; i++) { const o = place(e[i].n); w.copy(e[i].at).applyQuaternion(o.q).add(o.p); if (i) l += w.distanceTo(v); v.copy(w); } return l; };
  const L0 = ends.map(e => long(e, n => at0[n])), now = { p, q }, here = n => { now.p = bones[n].position; now.q = bones[n].quaternion; return now; };
  return () => { for (let i = 0; i < ends.length; i++) { const k = Math.sqrt(L0[i] / Math.max(1e-4, long(ends[i], here))) - 1; tone[i] = Math.min(.45, Math.max(-.22, k)); } };
}

/* The anatomy itself, to look at: bones, and over them every muscle as its own belly, each skinned to the bones it hangs between. */
export function anatomyGeo(H) {
  const pos = [], nor = [], col = [], si = [], sw = [], bel = [], idx = [], SIDES = 10, c = new THREE.Color(), pale = new THREE.Color('#e9e0cf'), a = new THREE.Vector3(), t = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
  const mirror = b => b > 1 && b < 10 ? b + 1 : b;
  const tube = (pts, rad, tintAt, boneAt, id, side) => { const base = pos.length / 3, n = pts.length;
    for (let i = 0; i < n; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)]; t.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize(); n1.set(0, 0, 1).addScaledVector(t, -t.z); if (n1.lengthSq() < 1e-4) n1.set(1, 0, 0).addScaledVector(t, -t.x); n1.normalize(); n2.crossVectors(t, n1);
      const r = rad(i / (n - 1)), [b0, b1, k] = boneAt(i / (n - 1)); tintAt(i / (n - 1), c);
      for (let j = 0; j < SIDES; j++) { const an = j / SIDES * Math.PI * 2; a.copy(n1).multiplyScalar(Math.cos(an)).addScaledVector(n2, Math.sin(an));
        pos.push((pts[i][0] + a.x * r) * side * H, (pts[i][1] + a.y * r) * H, (pts[i][2] + a.z * r) * H); nor.push(a.x * side, a.y, a.z); col.push(c.r, c.g, c.b); si.push(side > 0 ? b0 : mirror(b0), side > 0 ? b1 : mirror(b1), 0, 0); sw.push(1 - k, k, 0, 0); bel.push(id, r * H); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < SIDES; j++) { const p = base + i * SIDES + j, q = base + i * SIDES + (j + 1) % SIDES; if (side > 0) idx.push(p, q, p + SIDES, q, q + SIDES, p + SIDES); else idx.push(p, p + SIDES, q, q, p + SIDES, q + SIDES); } };
  for (const side of [1, -1]) {
    MUSCLES.forEach((m, id) => { const path = m.path, red = new THREE.Color(m.tint);
      tube(LINES[id], u => m.r * Math.max(.1, belly(m, u)) * .95, (u, o) => o.copy(pale).lerp(red, Math.min(1, belly(m, u) * 1.6)), u => path.length === 3 ? u < .5 ? [path[0][0], path[1][0], u * 2] : [path[1][0], path[2][0], u * 2 - 1] : [path[0][0], path[1][0], u], id + (side > 0 ? 0 : COUNT), side); });
    // bones: thigh, shin, upper arm, forearm, each a shaft with thicker ends
    const bone = (b, from, to, r) => tube(Array.from({ length: 9 }, (_, i) => from.map((v, j) => v + (to[j] - v) * i / 8)), u => r * (1 + .7 * Math.abs(2 * u - 1) ** 3), (u, o) => o.copy(pale), () => [b, b, 0], -1, side);
    bone(T, th(0, 0, 0), th(1, 0, 0), .011); bone(S, sh(0, 0, 0), sh(1, 0, 0), .009); bone(U, up(0, 0, 0), up(1, 0, 0), .008); bone(F, fo(0, 0, 0), fo(1, 0, 0), .007);
    bone(P, [.0, .03, -.01], [.085, .055, 0], .012); bone(C, [.01, CUT.sho + .02, .03], [.1, CUT.sho + .03, .0], .005); // hip bone and collar bone
    for (let i = 0; i < 6; i++) bone(i < 2 ? B : C, [.012, .1 + i * .027, .045], [.075, .09 + i * .027, .0], .004); for (let i = 0; i < 6; i++) bone(i < 2 ? B : C, [.075, .09 + i * .027, .0], [.012, .11 + i * .027, -.04], .004); // ribs
  }
  tube(Array.from({ length: 14 }, (_, i) => [0, -.02 + i * .026, -.03 - .012 * Math.sin(i / 13 * Math.PI)]), u => .011 * (1 + .25 * Math.sin(u * 13 * Math.PI) ** 2), (u, o) => o.copy(pale), u => u < .3 ? [P, B, u / .3] : u < .6 ? [B, 11, (u - .3) / .3] : [11, C, Math.min(1, (u - .6) / .3)], -1, 1); // the spine
  const geo = new THREE.BufferGeometry(), set = (k, v, m, A = Float32Array) => geo.setAttribute(k, new THREE.BufferAttribute(new A(v), m)); set('position', pos, 3); set('normal', nor, 3); set('color', col, 3); set('skinIndex', si, 4, Uint8Array); set('skinWeight', sw, 4); set('belly', bel, 2);
  geo.setIndex(idx); return geo;
}
export function anatomyOf(tone) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0 });
  m.onBeforeCompile = s => { s.uniforms.tone = tone; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 belly;uniform float tone[' + COUNT * 2 + '];')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nif(belly.x>-.5)transformed+=objectNormal*belly.y*tone[int(belly.x+.5)]*1.6;'); };
  return m;
}
