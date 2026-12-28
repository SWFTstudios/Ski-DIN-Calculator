/* Glasses, visors, new helmets and the masks that cover a whole head, and what each of them does to what you see in first person.
   kit.js and wear.js ask in here for their shapes; goggles.js draws the view from inside. Head sizes are in body heights, before rider.js scales the head.
   Everything is our own design. No real brands, no letters of anybody's logo. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { of } from './stuff.js';
import { V, clamp, mix, ease, put, sheet, lump, bowl, brim } from './kit.js'; // kit.js uses this file too, so nothing here may touch these before it is called
const TAU = Math.PI * 2, dark = '#111315', shade = (c, k) => new THREE.Color(c).multiplyScalar(k), pw = (v, n) => Math.sign(v) * Math.abs(v) ** n;
const luck = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }; // the same every time

/* What each id is. `kind` is the view from inside, in FRAMES below. `cover` hides the whole head, so no goggles, face or hair show with it. */
export const GLASSES = { round: { kind: 1 }, square: { kind: 2 }, aviator: { kind: 1 }, cat: { kind: 2 }, visor: { kind: 0 }, star: { kind: 4 }, heart: { kind: 5 }, shutter: { kind: 6 }, pixel: { kind: 7 }, threed: { kind: 8 }, boom: { kind: 3 } };
export const MASKS = { bag: { kind: 20, wall: '#b98d5a' }, robot: { kind: 21, wall: '#9c7446' }, pumpkin: { kind: 22, wall: '#e8791c' }, snowman: { kind: 23, wall: '#eef3f8' }, astro: { kind: 24, wall: '#e9ecef' } };
export const COVERS = Object.keys(MASKS), covers = look => Object.hasOwn(MASKS, look.hat), glasses = look => Object.hasOwn(GLASSES, look.eyes);
export const ownTone = look => MASKS[look.hat]?.wall || (look.hat === 'cone' ? '#f2652a' : null); // these keep their own colour, whatever colour your helmet is
// Hats you see the edge of: [how far down it comes, how fuzzy it is, how far in it comes at the sides].
const PEAK = { brim: [.2, .05, -.05], bucket: [.15, .06, .07], trapper: [.06, .17, .08], hood: [.06, .1, .2], cone: [.12, .03, 0], full: [.13, .05, -.04] };

/* What you look through, for goggles.js, or null for bare eyes. `lost` is what a crash took off you (yard.js): 16 the goggles, 128 the hat. */
export function seenThrough(o, lost = 0) {
  if (covers(o)) return lost & 128 ? null : { kind: MASKS[o.hat].kind, rim: MASKS[o.hat].wall, peak: 0, fuzz: .05, chin: 0 };
  const hat = lost & 128 ? 0 : PEAK[o.hat], eyes = lost & 16 || o.eyes === 'up' || o.eyes === 'none' || o.eyes === true ? -1 : GLASSES[o.eyes]?.kind ?? 0;
  return eyes < 0 && !hat ? null : { kind: eyes, rim: o.frame, peak: hat ? hat[0] : 0, fuzz: hat ? hat[1] : .05, sides: hat ? hat[2] : 0, chin: hat && o.hat === 'full' ? 1 : eyes === 0 && o.eyes === 'visor' ? .2 : 0, top: o.hat === 'hood' ? o.jacket : o.hat === 'trapper' ? '#e6dcc8' : ownTone(o) || (eyes === 3 && !hat ? o.lens : o.helmet) }; // the letters beside the two you look through are the lens colour
}
// Water, breath fog and the wiping glove need a lens to be on.
export const hasLens = (o, lost = 0) => !covers(o) && !(lost & 16) && !['up', 'none', true, 'boom', 'shutter'].includes(o.eyes);

/* ---------- glasses ----------
   Every pair sits on one gently bent sheet in front of the face: G(x, y) is a spot on it, `out` further from the face. */
const APART = .0315, OUTLINE = {
  round: t => [.0228 * Math.cos(t), .0228 * Math.sin(t)],
  aviator: t => { const c = Math.cos(t), s = Math.sin(t); return [.0262 * pw(c, .86) + .0022 * s * (s < 0 ? -1 : .3), .0218 * pw(s, .82) * (s < 0 ? 1.12 : .84)]; },
  square: t => { const c = pw(Math.cos(t), .46), s = pw(Math.sin(t), .46); return [.0268 * c * (1 + .07 * s), .0192 * s]; },
  cat: t => { const c = pw(Math.cos(t), .7), s = pw(Math.sin(t), .7); return [.0262 * c + .006 * clamp(c) * clamp(s) ** 2, .0168 * s + .0125 * clamp(c) ** 2 * clamp(s + .35)]; },
  star: t => { const k = Math.abs(((t - Math.PI / 2) / TAU * 5 % 1 + 1.5) % 1 - .5) * 2, r = mix(.0325, .0178, k); return [r * Math.cos(t), r * Math.sin(t)]; },
  heart: t => { const u = t - Math.PI / 2, x = Math.sin(u) ** 3, y = (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) / 16; return [-.0278 * x, .0262 * y + .003]; }
};
OUTLINE.shutter = OUTLINE.square;
export function specs(look, covered, lite) {
  const kind = look.eyes, z0 = covered ? .087 : .0785, bend = kind === 'boom' || kind === 'pixel' ? 1.2 : 4.6, G = (x, y, out = 0) => [x, y + .002, z0 - bend * x * x + out], f = look.frame, frame = [], lens = [];
  const bar = (a, b, r = .0016, tone = f) => { const p = V(...a), q = V(...b), g = new THREE.CapsuleGeometry(r, p.distanceTo(q), 3, 8); g.applyMatrix4(new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize()), V(1, 1, 1))); frame.push([g, tone]); };
  const arms = (x, y, r = .0017, tone = f) => { for (const s of [1, -1]) { const from = G(s * x, y); bar(from, [s * .0705, .0125, .018], r, tone); bar([s * .0705, .0125, .018], [s * .0715, .009, -.022], r, tone); } };
  const loop = (line, r, s, tone = f, n = 60) => { const pts = Array.from({ length: n }, (_, i) => { const [x, y] = line(i / n * TAU); return V(...G(s * (APART + x), y)); }); frame.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), lite ? 40 : n * 2, r, lite ? 5 : 8, true), tone]); };
  const pane = (line, s, swell = .0016) => sheet(lite ? 30 : 48, 5, (u, v) => { const [x, y] = line(u * TAU); return G(s * (APART + x * v), y * v, swell * (1 - v * v) - .0003); }, s > 0); // from the middle of the lens to its edge
  if (kind === 'visor') { // a shield that hangs from the helmet, down past the nose
    const at = (a, v, out = 0) => { const y = mix(.043, -.05 + .011 * (a / 1.4) ** 4, v), k = 1 - .16 * ((y - .018) / .07) ** 2; return [Math.sin(a) * (.0905 + out) * k, y, Math.cos(a) * (.1045 + out) * k - .004]; }, edge = v => sheet(48, 5, (u, w) => { const b = w * TAU, p = at((u - .5) * 2.9, v, Math.cos(b) * .0019); p[1] += Math.sin(b) * .0024; return p; }, true);
    frame.push([edge(0), f], [edge(1), shade(f, .55)]); for (const s of [1, -1]) frame.push([put(new THREE.CylinderGeometry(.0125, .0135, .006, 24), s * .0905, .022, .006, 0, 0, Math.PI / 2), f], [put(new THREE.CylinderGeometry(.005, .005, .008, 14), s * .092, .022, .006, 0, 0, Math.PI / 2), dark]);
    lens.push(sheet(lite ? 36 : 72, 10, (u, v) => at((u - .5) * 2.9, v), true));
  } else if (kind === 'boom') { // B, two big Os to look out of, M
    const O = s => { const [x, y, z] = G(s * .0268, 0); return put(new THREE.TorusGeometry(.0225, .0054, 10, lite ? 26 : 44), x, y, z, 0, s * .06, 0, 1, 1, .8); }, ink = look.lens;
    for (const s of [1, -1]) frame.push([O(s), f]);
    const slab = (x0, y0, x1, y1, w = .0092) => { const l = Math.hypot(x1 - x0, y1 - y0), [x, y, z] = G((x0 + x1) / 2, (y0 + y1) / 2); frame.push([put(lump(w, l + w * .5, .0088, 5, 14), x, y, z, 0, 0, -Math.atan2(x1 - x0, y1 - y0)), ink]); };
    slab(-.0915, -.0235, -.0915, .0235); for (const [y, r] of [[.0125, .0112], [-.0122, .0125]]) { const g = new THREE.TorusGeometry(r, .0046, 8, 22, Math.PI), [x, , z] = G(-.079, 0); frame.push([put(g, x - .001, y + .002, z, 0, 0, -Math.PI / 2, 1, 1.15, .95), ink]); } for (const y of [.0245, .0008, -.0245]) slab(-.09, y, -.078, y, .0088);
    slab(.0605, -.0235, .0605, .0235); slab(.0945, -.0235, .0945, .0235); slab(.0615, .0225, .0775, -.004); slab(.0935, .0225, .0775, -.004);
    bar(G(-.004, .006), G(.004, .006), .0028); arms(.054, .012, .0022);
  } else if (kind === 'pixel') { // the sunglasses of an old video game
    const ROWS = ['11111111111111111111', '01111111100111111110', '00111111000011111100', '00011110000001111000'], w = .0068; const cells = [];
    ROWS.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '1') return; const x = (i - 9.5) * w, y = .0115 - j * w, glint = j === 1 && (i === 3 || i === 13) || j === 2 && (i === 4 || i === 14) || j === 1 && (i === 4 || i === 14); cells.push([put(new THREE.BoxGeometry(w * 1.002, w * 1.002, .0062), ...G(x, y)), glint ? '#f4f6f8' : f]); }));
    frame.push(...cells); arms(.066, .0125, .0026);
  } else if (kind === 'threed') { // a cardboard pair from the cinema, one side red and one side blue
    const card = (x0, x1, y0, y1) => sheet(10, 1, (u, v) => G(mix(x0, x1, u), mix(y1, y0, v), .0004), true), back = (x0, x1, y0, y1) => sheet(10, 1, (u, v) => G(mix(x0, x1, u), mix(y1, y0, v), -.0008), false);
    for (const g of [card, back]) for (const b of [[-.066, .066, .017, .0225], [-.066, -.058, -.021, .017], [.058, .066, -.021, .017], [-.0085, .0085, -.007, .017], [-.066, -.0085, -.021, -.0155], [.0085, .066, -.021, -.0155]]) frame.push([of('matte', g(...b)), f]);
    for (const s of [1, -1]) frame.push([of('shell', sheet(8, 1, (u, v) => G(s > 0 ? mix(.0085, .058, u) : mix(-.058, -.0085, u), mix(.017, -.0155, v), -.0002), true)), s > 0 ? '#1597c9' : '#d8242f']);
    arms(.0655, .0125, .0022);
  } else {
    const line = OUTLINE[kind], wire = kind === 'round' || kind === 'aviator', r = wire ? .00125 : kind === 'shutter' ? .003 : .0026, side = APART + line(0)[0];
    for (const s of [1, -1]) { loop(line, r, s, f, kind === 'star' ? 90 : 60); if (kind !== 'shutter') lens.push(pane(line, s)); else for (let i = -2; i <= 2; i++) { const y = i * .0066; frame.push([put(lump(.0525, .0036, .0042, 4, 14), ...G(s * APART, y), -.35, s * -.27, 0), f]); } }
    if (wire) { bar(G(-.0098, .0055, .001), G(.0098, .0055, .001), .0013); if (kind === 'aviator') bar(G(-.013, .0155, .001), G(.013, .0155, .001), .0013); for (const s of [1, -1]) frame.push([put(lump(.0035, .0085, .0035, 2.4, 10), s * .0092, -.0045, z0 - .0045, 0, 0, s * .25), '#d8d3c8']); }
    else bar(G(-(APART + line(Math.PI)[0]) - .001, .006), G(APART + line(Math.PI)[0] + .001, .006), .0032);
    arms(side, kind === 'cat' ? .013 : .008, wire ? .0012 : .0024);
  }
  return { frame, lens };
}

/* ---------- helmets, hats and masks ----------
   Each gives the parts of one mesh, [shape, colour], like the hats in wear.js. */
const dome = (rx, ry, rz, y0, low, n = 2, seg = [72, 18]) => sheet(...seg, (u, v) => { const a = u * TAU, y = mix(ry, low, 1 - Math.cos(v * Math.PI / 2)), r = Math.max(0, 1 - Math.abs(y / ry) ** n) ** (1 / n); return [Math.sin(a) * rx * r, y0 + y, Math.cos(a) * rz * r - .004]; }, true);
// A cut-out laid on a curved wall: `wall(x, y, out)` is the wall and `line(t)` the outline, seen from the middle.
const cutout = (wall, cx, cy, line, out, n = 48) => sheet(n, 6, (u, v) => { const [x, y] = line(u * TAU); return wall(cx + x * v, cy + y * v, out); }, true);
const ribbon = (f, n = 60, r = .002, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => V(...f(i / (closed ? n : n - 1)))), closed), n * 2, r, 6, closed);
const horn = s => { const at = t => V(s * (.078 + .05 * Math.sin(t * 1.9)), .045 + .085 * t ** 1.5, -.002 + .012 * t); return sheet(18, 20, (u, v) => { const p = at(v), q = at(Math.min(1, v + .02)), d = q.sub(at(Math.min(.98, v))).normalize(), x = V(0, 0, 1), y = V().crossVectors(d, x), a = u * TAU, r = .0145 * (1 - v) ** .75 * (1 + .035 * Math.sin(v * 60)) + .0006; return [p.x + (y.x * Math.cos(a)) * r, p.y + y.y * Math.cos(a) * r, p.z + Math.sin(a) * r]; }, false); };
const edged = a => mix(.034, -.036, ease((Math.abs(((a + Math.PI * 3) % TAU) - Math.PI) / Math.PI - .27) / .2)); // the lower edge of the round helmet
const smooth = (c, tone = shade(c, .5)) => { const at = (a, v, k = 1) => bowl(a, .087 * Math.cos(Math.acos(edged(a) / .087) * v), k * .992); return [[of('shell', sheet(96, 26, (u, v) => at(u * TAU, v), true)), c], [of('rubber', ribbon(u => at(u * TAU, 1, .996), 80, .0024, true)), '#17191b'], [of('fleece', sheet(60, 2, (u, v) => { const a = u * TAU; return bowl(a, edged(a) + v * .012, .985 - v * .13); }, true)), dark]]; };

export const LIDS = {
  skate(c, look) { // the round one from the street, with eleven holes
    const l = smooth(c), hole = (a, y, r) => { const p = V(...bowl(a, y, .9935)), n = V(p.x / .0072, p.y / .0076, (p.z + .004) / .0092).normalize(); const g = new THREE.SphereGeometry(r, 16, 8); g.scale(1, 1, .16); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n)); return [of('rubber', put(g, p.x, p.y, p.z)), dark]; };
    for (const s of [1, -1]) l.push(hole(s * .5, .066, .0068), hole(s * 1.1, .058, .0068), hole(s * 1.72, .058, .0068), hole(s * 2.3, .062, .0068)); l.push(hole(Math.PI, .064, .0068));
    const band = (y, w, tone) => [of('shell', sheet(60, 2, (u, v) => bowl(u * TAU, y + (.5 - v) * w, .9975), true)), tone]; if (look.trim) l.push(band(.043, .006, look.trim)); return l;
  },
  full(c, look) { // a chin bar all the way round, for big days
    const l = smooth(c), tone = look.trim || shade(c, .42), wall = (a, y, k = 1) => { const f = Math.abs(a), t = clamp((-.034 - y) / .066); return [Math.sin(a) * (.0885 - .012 * t) * k, y, Math.cos(a) * (mix(.094, .116, ease(1 - f / 1.5)) - .008 * t) * k - .004]; };
    const top = a => mix(-.054, -.012, ease((Math.abs(a) - .75) / .75)), low = a => mix(-.101, -.082, ease(Math.abs(a) / 2)), W = 2.05;
    for (const [k, flip] of [[1, true], [.955, false]]) l.push([of(flip ? 'shell' : 'fleece', sheet(72, 10, (u, v) => { const a = (u - .5) * 2 * W, b = Math.sin(v * Math.PI) * .004 * (flip ? 1 : 0), p = wall(a, mix(top(a), low(a), v), k); p[0] += Math.sin(a) * b; p[2] += Math.cos(a) * b; return p; }, flip)), flip ? c : dark]);
    for (const e of [top, low]) l.push([of('rubber', ribbon(u => { const a = (u - .5) * 2 * W; return wall(a, e(a), .98); }, 60, .0026)), '#17191b']);
    for (const x of [-1, 0, 1]) l.push([of('rubber', cutout((a, y, o) => wall(a, y, 1 + o), x * .2, -.077, t => [.072 * pw(Math.cos(t), .5), .0062 * pw(Math.sin(t), .6)], .038, 24)), dark]); for (const s of [1, -1]) l.push([of('shell', cutout((a, y, o) => wall(a, y, 1 + o), s * .95, -.062, t => [.3 * pw(Math.cos(t), .7), .009 * pw(Math.sin(t), .7) + .006 * Math.cos(t) * s], .046, 28)), tone]);
    const visor = lay => sheet(28, 6, (u, v) => { const a = (u - .5) * 1.8, p = bowl(a, .049 - lay, 1.01), out = v * .05 * Math.sqrt(Math.max(0, 1 - ((u - .5) * 2) ** 2 * .8)); return [p[0] + Math.sin(a) * out * .6, p[1] + v * .012, p[2] + Math.cos(a) * out]; }, !lay); l.push([of('shell', visor(0)), tone], [of('rubber', visor(.003)), dark]); return l;
  },
  disco(c, look) { // a few hundred little mirrors
    const l = smooth('#5b6068'), tint = new THREE.Color(c); for (let j = 0; j < 12; j++) { const y = mix(.0835, -.03, j / 11), r = Math.sqrt(Math.max(.02, 1 - (y / .089) ** 2)), n = Math.max(6, Math.round(44 * r)); for (let i = 0; i < n; i++) { const a = (i + .5 * (j % 2)) / n * TAU; if (y < edged(a) + .004) continue; const p = V(...bowl(a, y, 1.0)), q = V(p.x / .0072, p.y / .0076, (p.z + .004) / .0092).normalize(), g = new THREE.BoxGeometry(.0098, .0088, .0016), k = luck(i * 7 + j * 131); g.applyMatrix4(new THREE.Matrix4().lookAt(q, V(), V(0, 1, 0)).setPosition(p.x + q.x * .0008, p.y + q.y * .0008, p.z + q.z * .0008)); l.push([of('metal', g), new THREE.Color('#ffffff').lerp(tint, .25 + .6 * k).multiplyScalar(.55 + .55 * luck(i * 3 + j * 17))]); } } return l;
  },
  viking(c, look) { // an iron cap with a band, rivets and two horns
    const l = smooth(c); for (const [y, w] of [[.036, .013]]) l.push([of('metal', sheet(80, 2, (u, v) => { const a = u * TAU; return bowl(a, Math.max(edged(a) + .004, y - .02 * Math.abs(Math.sin(a))) + (.5 - v) * w, 1.012); }, true)), look.trim || '#c79a3f']);
    l.push([of('metal', sheet(6, 40, (u, v) => { const t = mix(.02, Math.PI - .1, v), y = .0875 * Math.sin(t), z = Math.cos(t) >= 0 ? 0 : Math.PI, p = bowl(z, Math.min(.0868, y), 1.014); return [(u - .5) * .015, p[1] + .001, p[2]]; }, true)), look.trim || '#c79a3f']);
    for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * TAU, p = bowl(a, Math.max(edged(a) + .004, .036 - .02 * Math.abs(Math.sin(a))), 1.02); l.push([of('metal', put(new THREE.SphereGeometry(.0026, 8, 6), ...p)), '#f0d48a']); }
    for (const s of [1, -1]) l.push([of('leather', horn(s)), '#e9dcc0'], [of('metal', put(new THREE.TorusGeometry(.0145, .0032, 8, 22), s * .081, .046, -.002, 0, Math.PI / 2, s * .3)), look.trim || '#c79a3f']); return l;
  },
  crown(c, look) { // a gold crown pushed down over a helmet
    const gold = look.trim || '#e2b23c', l = smooth(c), at = (a, y, k) => { const p = bowl(a, .036, k); return [p[0] * (1 + (y - .036) * 1.7), y, (p[2] + .004) * (1 + (y - .036) * 1.7) - .004]; }, tip = a => { const k = Math.abs((a / TAU * 8 % 1 + 1) % 1 - .5) * 2; return .072 + .038 * k ** 1.5; };
    for (const [k, flip] of [[1.03, true], [1.012, false]]) l.push([of('metal', sheet(128, 6, (u, v) => { const a = u * TAU; return at(a, mix(tip(a), .037, v), k); }, flip)), flip ? gold : shade(gold, .6)]);
    for (const y of [.039, .0615]) l.push([of('metal', ribbon(u => at(u * TAU, y, 1.035), 60, .0024, true)), shade(gold, .85)]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; l.push([of('metal', put(new THREE.SphereGeometry(.0052, 12, 8), ...at(a, .113, 1.02))), '#fff0b8'], [of('shell', put(new THREE.OctahedronGeometry(.0068, 1), ...at(a, .05, 1.045), 0, a)), ['#c22742', '#1f7fd0', '#24a06a', '#7a3fc0'][i % 4]]); } return l;
  },
  cone(c) { // from the side of the road
    const l = [], R = y => mix(.088, .016, clamp((y - .034) / .235) ** .92), ring = (y0, y1, out, tone, stuff = 'rubber') => l.push([of(stuff, sheet(56, 8, (u, v) => { const a = u * TAU, y = mix(y1, y0, v), r = R(y) + out; return [Math.sin(a) * r, y, Math.cos(a) * r * 1.05 - .003]; }, true)), tone]);
    ring(.034, .269, 0, c); ring(.105, .143, .0008, '#eef0ee', 'shell'); ring(.178, .204, .0008, '#eef0ee', 'shell'); l.push([put(new THREE.CylinderGeometry(.013, .0165, .006, 20), 0, .27, -.003), shade(c, .8)], [of('rubber', put(lump(.225, .0135, .235, 7, 40), 0, .036, -.003)), '#1b1d20']); return l;
  },

  /* ---------- whole head ---------- */
  bag(c) { // a paper bag with two holes torn in it and a face in marker
    const E = 7, wall = (x, y, o = 0) => { const k = 1 + .02 * Math.sin(y * 40 + 1); return [x, y, (.0985 + o) * k * (1 - .16 * Math.abs(x / .092) ** 6)]; }, box = (u, v, o = 0) => { const a = u * TAU, s = Math.sin(a), k = Math.cos(a), r = (Math.abs(s) ** E + Math.abs(k) ** E) ** (-1 / E), y = mix(.142, -.118, v), crease = .0013 * Math.sin(y * 62 + a * 2.0) * Math.sin(a * 3 + y * 19) + .0016 * (1 - Math.abs(Math.sin(y * 24 + a + .8 * Math.sin(a * 3)))) ** 6 + .0014 * (1 - Math.abs(Math.sin(a * 2 - y * 33))) ** 8, pinch = 1 - .05 * Math.sin(v * Math.PI) ** 2 * Math.abs(s * k) * 2, low = v > .93 ? .0045 * Math.sin(a * 44) : 0; return [s * r * (.0925 * pinch + crease + o), y + low, k * r * (.0985 * pinch + crease + o) - .001]; };
    const l = [[of('matte', sheet(144, 40, (u, v) => box(u, v), true)), c], [of('matte', sheet(72, 6, (u, v) => box(u, .55 + v * .45, -.002), false)), shade(c, .45)]];
    l.push([of('matte', sheet(20, 20, (u, v) => { const x = (u - .5) * 2, z = (v - .5) * 2, r = (Math.abs(x) ** E + Math.abs(z) ** E) ** (1 / E) || 1, m = Math.max(Math.abs(x), Math.abs(z)), k = m / r; return [x * k * .0925, .142 - .004 * Math.exp(-((z / .12) ** 2)) + .0012 * Math.sin(x * 9 + z * 6), z * k * .0985 - .001]; }, false)), shade(c, .95)]);
    for (const s of [1, -1]) { const rip = k => t => { const n = 1 + .09 * Math.sin(t * 5 + s) + .05 * Math.sin(t * 11 + s * 2); return [k * .0185 * n * Math.cos(t), k * .0165 * n * Math.sin(t)]; }; l.push([of('matte', cutout(wall, s * .034, .006, rip(1.16), .0044)), shade(c, 1.35)], [of('matte', cutout(wall, s * .034, .006, rip(1), .005)), '#0b0a09'], [of('shell', cutout(wall, s * .031, .005, t => [.0066 * Math.cos(t), .0066 * Math.sin(t)], .0053, 20)), '#e9e4dd'], [of('shell', cutout(wall, s * .03, .0045, t => [.0034 * Math.cos(t), .0034 * Math.sin(t)], .0057, 16)), dark]);
      l.push([of('matte', ribbon(t => wall(s * (.02 + .032 * t), .037 + .007 * Math.sin(t * 2.4 + (s > 0 ? .5 : 0)), .0045), 12, .0019)), '#1a1410']); }
    l.push([of('matte', ribbon(t => { const x = (t - .5) * .078; return wall(x, -.05 - .02 * Math.cos(x / .039 * 1.5) + (t > .8 ? .006 : 0), .0045); }, 24, .0021)), '#1a1410']); for (const x of [-.018, .002, .02]) l.push([of('matte', ribbon(t => wall(x, -.062 - .013 * t + (Math.abs(x) > .01 ? .003 : -.001), .0045), 6, .0015)), '#1a1410']); return l;
  },
  robot(c, look) { // a cardboard box with a slot, bottle tops and a spring
    const t = look.trim || '#c9ced2', w = .108, h = [-.112, .132], d = .112, l = [], tape = '#cdb98a', slab = (sx, sy, sz, x, y, z, tone, stuff = 'matte', rx = 0, ry = 0, rz = 0) => l.push([of(stuff, put(new THREE.BoxGeometry(sx, sy, sz), x, y, z, rx, ry, rz)), tone]);
    slab(w * 2, h[1] - h[0], d * 2, 0, (h[0] + h[1]) / 2, 0, c); slab(w * 2 + .002, .003, .036, 0, h[1] + .0006, 0, tape); slab(.036, .05, .002, 0, h[1] - .024, d + .0006, tape); slab(w * 2 + .003, .006, d * 2 + .003, 0, h[0] + .003, 0, shade(c, .7));
    slab(.158, .04, .003, 0, .008, d + .0002, '#0b0c0e', 'rubber'); for (const y of [.03, -.014]) slab(.166, .0045, .004, 0, y, d + .001, shade(c, 1.2)); for (const s of [1, -1]) { l.push([of('shell', put(new THREE.SphereGeometry(.0105, 18, 12), s * .036, .008, d + .001, 0, 0, 0, 1, 1, .35)), look.lens || '#35d0ff'], [of('metal', put(new THREE.TorusGeometry(.0125, .0022, 8, 26), s * .036, .008, d + .003)), t]);
      l.push([of('metal', put(new THREE.CylinderGeometry(.021, .024, .016, 26), s * (w + .007), .01, 0, 0, 0, Math.PI / 2)), t], [of('metal', put(new THREE.CylinderGeometry(.008, .012, .022, 18), s * (w + .018), .01, 0, 0, 0, -s * Math.PI / 2)), shade(t, .7)]); }
    slab(.1, .034, .002, 0, -.058, d + .0004, '#d9dde0', 'metal'); for (let i = -4; i <= 4; i++) slab(.0022, .034, .003, i * .0108, -.058, d + .0008, '#2a2f34'); slab(.1, .0022, .003, 0, -.058, d + .0008, '#2a2f34');
    [['#d8242f', -.06], ['#f2c230', -.04], ['#24a06a', -.02]].forEach(([k, x]) => l.push([of('shell', put(new THREE.CylinderGeometry(.0068, .0068, .005, 18), x, .068, d + .002, Math.PI / 2)), k])); slab(.05, .012, .002, .045, .068, d + .0004, '#1b1e21'); slab(.028, .006, .003, .036, .068, d + .0008, '#ceff29');
    l.push([of('metal', ribbon(u => [Math.cos(u * 34) * .0065, h[1] + .002 + u * .05, Math.sin(u * 34) * .0065], 90, .0012)), t], [of('shell', put(new THREE.SphereGeometry(.0115, 16, 12), 0, h[1] + .062, 0)), '#e33b2f']); return l;
  },
  pumpkin(c) { // carved by hand
    const R = (a, y) => { const k = clamp(1 - Math.abs(y / .122) ** 2.5, 0) ** (1 / 2.5); return k * (1 + .045 * (Math.abs(Math.cos(a * 5)) ** .6 - .6)); }, at = (a, y, o = 0) => { const r = R(a, y); return [Math.sin(a) * (.119 * r + o), y + .004, Math.cos(a) * (.119 * r + o) - .002]; }, wall = (x, y, o) => at(x / .112, y, o), glow = '#ffb21a', l = [[of('shell', sheet(140, 34, (u, v) => at(u * TAU, -.122 * Math.cos(v * Math.PI) * -1 * .999), true)), c]];
    const cut = (x, y, line, n = 60) => l.push([of('matte', cutout(wall, x, y, t => line(t).map(v => v * 1.14), .0016, n)), shade(c, .55)], [of('shell', cutout(wall, x, y, line, .0024, n)), glow], [of('matte', cutout(wall, x, y + .0016, t => line(t).map(v => v * .82), .003, n)), '#2a1204']);
    const tri = (k, up = 1) => t => { const u = ((t - Math.PI / 2 * up) / TAU * 3 % 1 + 1.5) % 1 - .5, r = k / (2 * Math.cos(u * TAU / 3 * 0 + (Math.abs(u) - .5) * TAU / 3)); return [r * Math.cos(t), r * Math.sin(t)]; };
    for (const s of [1, -1]) cut(s * .042, .024, tri(.026)); cut(0, -.006, tri(.0125));
    cut(0, -.05, t => { const x = .064 * pw(Math.cos(t), .85), up = Math.sin(t) > 0, bow = .026 * (x / .064) ** 2, tooth = Math.abs(((x / .064 * 2.5 + (up ? 0 : .5)) % 1 + 1) % 1 - .5) < .2 ? .009 : 0; return [x, up ? .009 * Math.sqrt(1 - (x / .0645) ** 2) + bow - tooth * .8 : -.019 * Math.sqrt(1 - (x / .0645) ** 2) + bow + tooth]; }, 160);
    l.push([of('leather', sheet(12, 8, (u, v) => { const a = u * TAU, r = mix(.011, .021, v ** 3) * (1 + .16 * Math.cos(a * 5)), y = mix(.036, 0, v); return [Math.sin(a) * r + .014 * (1 - v) ** 2, .121 + y, Math.cos(a) * r]; }, true)), '#5d6b2c'], [of('leather', put(new THREE.CircleGeometry(.0105, 12), .014, .1568, 0, -Math.PI / 2)), '#8a9550']); return l;
  },
  snowman(c, look) { // rolled at the bottom of the run
    const at = (a, y, o = 0) => { const r = Math.sqrt(Math.max(0, 1 - (y / .118) ** 2)) * (.118 + .0013 * Math.sin(a * 7 + y * 90) * Math.sin(y * 130 + a * 3)) + o; return [Math.sin(a) * r, y + .004, Math.cos(a) * r - .002]; }, wall = (x, y, o) => at(x / .114, y, o), l = [[of('fleece', sheet(96, 44, (u, v) => at(u * TAU, .118 * Math.cos(v * Math.PI)), true)), c]], coal = (x, y, r) => l.push([of('rubber', put(new THREE.DodecahedronGeometry(r, 1), ...wall(x, y, .001))), '#1b1c1e']);
    for (const s of [1, -1]) coal(s * .036, .026, .0125); for (let i = -3; i <= 3; i++) coal(i * .0165, -.05 + .0026 * i * i, .0066);
    l.push([of('matte', put(new THREE.ConeGeometry(.0125, .085, 14, 6), .003, -.004, .152, Math.PI / 2 + .06)), '#f07a1c']); for (const [a, b] of [[.1, 1.1], [-.1, -1.1]]) l.push([of('leather', ribbon(t => { const p = at(b * 1.45, .06 + t * .06, .006 + t * .035); return p; }, 8, .0028)), '#5a3f2a'], [of('leather', ribbon(t => at(b * (1.45 - t * .22), .1 + t * .032, .03 + t * .012), 5, .002)), '#5a3f2a']);
    const y0 = .098, hat = look.trim || '#1a1c20'; l.push([of('wool', put(new THREE.CylinderGeometry(.086, .088, .006, 40), 0, y0, -.004)), hat], [of('wool', put(new THREE.CylinderGeometry(.06, .056, .075, 40), 0, y0 + .04, -.004)), hat], [of('webbing', put(new THREE.CylinderGeometry(.0578, .0575, .013, 40, 1, true), 0, y0 + .011, -.004)), '#c22742']); return l;
  },
  astro(c, look) { // white shell, gold glass
    const at = (a, y, k = 1) => { const r = Math.max(0, 1 - Math.abs(y / .124) ** 2.3) ** (1 / 2.3) * k; return [Math.sin(a) * .124 * r, y + .006, Math.cos(a) * .127 * r - .003]; }, wall = (x, y, o) => at(x, y, 1 + o), l = [[of('shell', sheet(96, 36, (u, v) => at(u * TAU, .124 * Math.cos(v * Math.PI * .985)), true)), c]], eye = t => [1.12 * pw(Math.cos(t), .62), .064 * pw(Math.sin(t), .62)], tone = look.trim || '#d8602b';
    l.push([of('metal', cutout(wall, 0, .008, eye, .026, 96)), look.lens || '#e2a63c'], [of('shell', ribbon(u => { const [x, y] = eye(u * TAU); return wall(x, .008 + y, .022); }, 90, .0062, true)), shade(c, .82)]);
    for (const s of [1, -1]) l.push([of('shell', put(new THREE.CylinderGeometry(.031, .034, .022, 30), s * .124, .004, -.012, 0, 0, Math.PI / 2)), shade(c, .9)], [of('metal', put(new THREE.CylinderGeometry(.013, .013, .026, 20), s * .126, .004, -.012, 0, 0, Math.PI / 2)), '#8c9298']);
    l.push([of('shell', put(new THREE.TorusGeometry(.088, .0125, 10, 60), 0, -.1, -.003, Math.PI / 2)), shade(c, .8)], [of('metal', put(new THREE.TorusGeometry(.0905, .0052, 8, 60), 0, -.114, -.003, Math.PI / 2)), '#8c9298'], [of('shell', sheet(6, 30, (u, v) => { const t = mix(.5, 2.9, v), p = at(0, .124 * Math.sin(Math.min(t, Math.PI - .02)), 1.006); return [(u - .5) * .022, p[1], Math.cos(t) >= 0 ? p[2] : -p[2] - .006]; }, true)), tone]);
    l.push([put(new THREE.CylinderGeometry(.0016, .0016, .05, 8), .124, .055, -.012), '#8c9298'], [of('shell', put(new THREE.SphereGeometry(.006, 12, 8), .124, .083, -.012)), tone]); return l;
  }
};
export const MADE_OF = { skate: 'shell', full: 'shell', disco: 'metal', viking: 'metal', crown: 'shell', cone: 'rubber', bag: 'matte', robot: 'matte', pumpkin: 'shell', snowman: 'fleece', astro: 'shell' };
