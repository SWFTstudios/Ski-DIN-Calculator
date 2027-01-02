/* The riders' faces: six real head shapes on one mesh, one skin picture that takes any skin tone, and hair and beards grown in layers.
   tools/face/build.py makes the files, from MakeHuman's free (CC0) head. Sizes are in body heights, in the same space as kit.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { LAY, shine, patches, hollows } from './stuff.js';
import { PARTS } from './feelings.js';
export const PEOPLE = ['one', 'two', 'three', 'four', 'five', 'six'];
let mesh = null, picture = null, units = null;
export function unpackFace(buffer) {
  const n = new DataView(buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), T = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array }, a = {};
  for (const [k, [at, size, type]] of Object.entries(h.parts)) a[k] = new T[type](buffer, 4 + n + at, size); mesh = { ...h, ...a };
  // No hair grows in the ear or on it
  for (let i = 0; i < mesh.count; i++) { const [x, y, z] = [0, 1, 2].map(k => mesh.shapes[i * 3 + k] * mesh.scale); if (y < .009 && z > -.0245 && z < .0035 && Math.abs(x) > (y > -.004 ? .0625 : .055) || Math.abs(x) > .0635 && y < .012) mesh.wear[i * 3 + 2] = 0; }
  return mesh;
}
/* How each point moves for every small movement of a face, from tools/face/moods.py. Only the points that move are in the file. */
export function unpackMoods(buffer) {
  const n = new DataView(buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))); units = {};
  for (const [k, [at, size]] of Object.entries(h.units)) units[k] = { which: new Uint16Array(buffer.slice(4 + n + at, 4 + n + at + size * 2)), by: Float32Array.from(new Int16Array(buffer.slice(4 + n + at + size * 2, 4 + n + at + size * 8)), v => v * h.scale) }; return units;
}
export async function fetchFace(base = '/cloth/') {
  const get = async (f, as) => { const r = await fetch(base + f); if (!r.ok) throw Error('No ' + f); return r[as](); };
  if (!picture) { const img = await createImageBitmap(await get('face.webp', 'blob'), { imageOrientation: 'flipY' }); picture = new THREE.Texture(img); picture.flipY = false; picture.colorSpace = THREE.NoColorSpace; picture.generateMipmaps = true; picture.minFilter = THREE.LinearMipmapLinearFilter; picture.anisotropy = 8; picture.needsUpdate = true; }
  if (!mesh) unpackFace(await get('face.cloth', 'arrayBuffer'));
  if (!units) await get('moods.cloth', 'arrayBuffer').then(unpackMoods).catch(e => console.warn(e)); // without it the face just stays still
}
export const faceReady = () => !!mesh;
/* How far the scalp is from the middle of the head in any direction, ears left out. Measured once for each head, then read from a table. */
const skulls = [], NU = 48, NV = 24, folds = [];
export function skullOf(head) {
  const who = Math.max(0, PEOPLE.indexOf(head)); if (!mesh) return () => .088;
  const T = skulls[who] ||= (() => { const n = mesh.count, S = mesh.shapes.subarray(who * n * 3, who * n * 3 + n * 3), pts = [], t = new Float32Array((NU + 1) * (NV + 1));
    for (let i = 0; i < n; i++) { const [x, y, z] = [0, 1, 2].map(k => S[i * 3 + k] * mesh.scale); if (y < -.075 || Math.abs(x) > .06 && y < .025 && mesh.wear[i * 3 + 2] < 90) continue; const d = [x, y - .012, z + .008], r = Math.hypot(...d); if (r > .05) pts.push([d[0] / r, d[1] / r, d[2] / r, r]); }
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const a = i / NU * Math.PI * 2, e = (j / NV - .5) * Math.PI, X = Math.sin(a) * Math.cos(e), Y = Math.sin(e), Z = Math.cos(a) * Math.cos(e); let s = 0, w = 0; for (const [x, y, z, r] of pts) { const c = 1 - (x * X + y * Y + z * Z), k = 1 / (c * c + 1e-5); s += r * k; w += k; } t[j * (NU + 1) + i] = s / w; } return t; })();
  return ([x, y, z]) => { let a = Math.atan2(x, z); if (a < 0) a += Math.PI * 2; const u = a / (Math.PI * 2) * NU, v = (Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + .5) * NV, i = Math.min(NU - 1, Math.floor(u)), j = Math.min(NV - 1, Math.floor(v)), p = u - i, q = v - j, at = (m, n) => T[n * (NU + 1) + m]; return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q; };
}

/* One face, H tall. `inside(p)` moves a point in under the hat, goggles or neck tube. `whole`: no hat, so the hair covers the crown too. Returns the skin, and the hair and beard if there are any. */
export function makeFace(H, look, inside, { hair, cut, whole, beard, lite, hidden, tame } = {}) {
  const n = mesh.count, who = Math.max(0, PEOPLE.indexOf(look.head)), S = mesh.shapes.subarray(who * n * 3, who * n * 3 + n * 3), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), wear = cut ? mesh.wear.slice() : mesh.wear, p = [0, 0, 0], under = new Uint8Array(n), seen = [], rest0 = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[k] = S[i * 3 + k] * mesh.scale; inside(p); rest0.set(p, i * 3); under[i] = hidden?.(p) ? 1 : 0; pos[i * 3] = p[0] * H; pos[i * 3 + 1] = p[1] * H; pos[i * 3 + 2] = p[2] * H; uv[i * 2] = mesh.uv[i * 2] / 65535 * 2; uv[i * 2 + 1] = mesh.uv[i * 2 + 1] / 65535 * 2; }
  // The haircut: how thick, how long and which way at each point of the scalp, from its true shape and not from where a hat presses it
  const style = cut && new Float32Array(n * 4); if (cut) for (let i = 0; i < n; i++) { const [x, y, z] = [0, 1, 2].map(k => S[i * 3 + k] * mesh.scale), [thick, long, lift = 0, back = 0] = cut.at(Math.atan2(x, z + .008), y, x, z); style.set([wear[i * 3 + 2] / 255 * thick, long, lift, back], i * 4); wear[i * 3 + 2] = Math.round(wear[i * 3 + 2] * thick * Math.min(1, Math.max(0, (rest0[i * 3 + 1] + .1) / .03))); } // and it thins out down the back of the neck
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('wear', new THREE.BufferAttribute(wear, 3, true)); g.setIndex(new THREE.BufferAttribute(mesh.index, 1)); g.computeVertexNormals();
  for (let i = 0; i < mesh.index.length; i += 3) { const [a, b, c] = mesh.index.subarray(i, i + 3); if (!(under[a] && under[b] && under[c])) seen.push(a, b, c); } // what is `hidden` under the hat, goggles or neck tube is never drawn
  { const N = g.attributes.normal, at = new Map(), v = [0, 1, 2]; // the seam at the back shares its normals, so it doesn't show
    for (let i = 0; i < n; i++) { const k = S[i * 3] + ',' + S[i * 3 + 1] + ',' + S[i * 3 + 2], j = at.get(k); if (j === undefined) at.set(k, i); else { const s = v.map(q => N.array[i * 3 + q] + N.array[j * 3 + q]), l = Math.hypot(...s) || 1; for (const q of v) N.array[i * 3 + q] = N.array[j * 3 + q] = s[q] / l; } } }
  g.setIndex(seen);
  g.setAttribute('cave', new THREE.BufferAttribute(folds[who] ||= hollows(Float32Array.from(S, v => v * mesh.scale), mesh.index), 2)); // the folds of this head, found once
  { const nape = new Float32Array(n), up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // how much each point belongs to the neck, and stays with the shoulders when the head turns. The chin doesn't
    for (let i = 0; i < n; i++) { const y = -rest0[i * 3 + 1], z = rest0[i * 3 + 2]; const b = up(.2, 1, Math.abs(Math.atan2(rest0[i * 3], z - .005)) / Math.PI); nape[i] = up(.076 - .026 * b, .11 - .022 * b, y) * (1 - up(.046, .06, z) * (1 - up(.09, .102, y))); } g.setAttribute('nape', new THREE.BufferAttribute(nape, 1)); }
  const at_ = [0, 0, 0], comb = (i, d, t) => { // where a layer of the haircut lies: `d` is how far out. Big hair is a ball round the head, a flat top is cut off level
    const N = g.attributes.normal.array, [lift, back] = [style[i * 4 + 2], style[i * 4 + 3]]; let nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
    if (cut.round) { const x = pos[i * 3] / H, y = pos[i * 3 + 1] / H - .02, z = pos[i * 3 + 2] / H + .012, l = Math.hypot(x, y, z) || 1; nx = x / l; ny = y / l; nz = z / l; }
    if (cut.square) { const y = pos[i * 3 + 1] / H, k = Math.min(1, Math.max(0, (y - .036) / .03)), top = (cut.top - y) * t * k * H * tameAt(i); at_[0] = nx * d * (1 - k) + pos[i * 3] * .1 * t * k; at_[1] = Math.max(top, ny * d * (1 - k)); at_[2] = nz * d * (1 - k) + pos[i * 3 + 2] * .08 * t * k; return; }
    at_[0] = nx * d; at_[1] = ny * d + lift * d - d * t * .1; at_[2] = nz * d - back * d * t; }, tameAt = i => tame ? tame(pos[i * 3] / H, pos[i * 3 + 1] / H, pos[i * 3 + 2] / H) : 1;
  const grow = (slot, long, L) => { // the same skin again, L times, each a little further out
    const pick = [], idx = [], to = new Map(), I = mesh.index; for (let i = 0; i < I.length; i += 3) if ((whole && slot === 2 || pos[I[i] * 3 + 1] < .036 * H) && wear[I[i] * 3 + slot] + wear[I[i + 1] * 3 + slot] + wear[I[i + 2] * 3 + slot] > (cut && slot === 2 ? 24 : 60)) for (let k = 0; k < 3; k++) { let q = to.get(I[i + k]); if (q === undefined) { to.set(I[i + k], q = pick.length); pick.push(I[i + k]); } idx.push(q); }
    const m = pick.length, P = new Float32Array(m * L * 3), N = new Float32Array(m * L * 3), W = new Float32Array(m * L * 3), K = new Float32Array(m * L), U = new Float32Array(m * L * 2), all = [], nor = g.attributes.normal.array;
    for (let l = 0; l < L; l++) { const t = (l + .3) / L; pick.forEach((i, k) => { const o = l * m + k, w = wear[i * 3 + slot] / 255, d = t * (cut && slot === 2 ? style[i * 4 + 1] : long) * H * (slot === 2 ? .12 + .88 * w * w : .35 + .65 * w) * (slot === 1 ? 1 - .97 * Math.min(1, Math.max(0, (Math.abs(Math.atan2(pos[i * 3], pos[i * 3 + 2])) - 1.2) / .3)) : tame ? tame(pos[i * 3] / H, pos[i * 3 + 1] / H, pos[i * 3 + 2] / H) : 1); if (slot === 2 && cut) comb(i, d, t); else at_[0] = at_[1] = at_[2] = 0; for (let q = 0; q < 3; q++) { P[o * 3 + q] = pos[i * 3 + q] + (slot === 2 && cut ? at_[q] : nor[i * 3 + q] * d - (q === 1 ? d * t * (slot === 1 ? .55 : .15) : 0)); N[o * 3 + q] = nor[i * 3 + q]; } K[o] = g.attributes.nape.array[i]; W[o * 3] = t; W[o * 3 + 1] = w; W[o * 3 + 2] = wear[i * 3] / 255; U[o * 2] = uv[i * 2]; U[o * 2 + 1] = uv[i * 2 + 1]; }); for (const i of idx) all.push(i + l * m); }
    const f = new THREE.BufferGeometry(); f.userData = { pick, layers: L, was: P.slice() }; f.setAttribute('position', new THREE.BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.BufferAttribute(N, 3)); f.setAttribute('wear', new THREE.BufferAttribute(W, 3)); f.setAttribute('nape', new THREE.BufferAttribute(K, 1)); f.setAttribute('uv', new THREE.BufferAttribute(U, 2)); f.setIndex(all); return f; };
  const made = { skin: g, hair: hair && !(cut && !cut.at(0, .09, 0, 0)[0]) && grow(2, .0075, lite ? Math.ceil((cut?.layers || 6) / 2) : cut?.layers || 6), beard: beard && grow(1, .0145, lite ? 4 : 8) };
  if (!units) return made;
  /* Where the lips meet, so the teeth sit right behind them in every head. */
  let seam; { let far = 9, spot = 0; for (let i = 0; i < n; i++) { const [x, y, z] = [0, 1, 2].map(k => mesh.shapes[i * 3 + k] * mesh.scale); if (Math.abs(x) < .0015 && y < -.045 && y > -.0605 && z > .055 && z < far) { far = z; spot = i; } } seam = [0, pos[spot * 3 + 1] / H, pos[spot * 3 + 2] / H]; } // the same point on every head: found on the first
  /* How far each point lies behind the lips. The shader leaves out what is deep, so the teeth show behind a clean edge. `room` is how much chin there is below the lips. */
  const deep = new Float32Array(n), front = new Map(), cell = (x, y) => Math.round(x / .003) + ',' + Math.round(y / .003); let chin = 0;
  for (let i = 0; i < n; i++) { const x = pos[i * 3] / H, y = pos[i * 3 + 1] / H, z = pos[i * 3 + 2] / H, k = cell(x, y); if (z > (front.get(k) ?? -9)) front.set(k, z); if (Math.abs(x) < .006 && z > seam[2] - .012) chin = Math.min(chin, y); }
  for (let i = 0; i < n; i++) { const x = pos[i * 3] / H, y = pos[i * 3 + 1] / H, z = pos[i * 3 + 2] / H; if (Math.abs(x) < .027 && Math.abs(y - seam[1]) < .013 && z > .02) deep[i] = Math.max(0, front.get(cell(x, y)) - z) * 1000; }
  g.setAttribute('deep', new THREE.BufferAttribute(deep, 1)); seam[3] = seam[1] - chin;
  const move = mover(H, g, [made.hair, made.beard].filter(Boolean), pos.slice(), S, LIDS[who]); move({});
  const hairs = lite && lite !== 'face' ? null : bristles(H, g, who, pos0 => { const d = mesh.scale; return under[pos0] || Math.abs(S[pos0 * 3 + 2] * d - rest0[pos0 * 3 + 2]) > .006; }, look);
  return { ...made, seam, hairs: hairs?.g, move: (face, gaze) => { const news = move(face, gaze); if (news) hairs?.follow(); return news; } };
}
/* Each head's eyelids, in thousandths of its height from the middle of the eye: the lower lid, the upper lid as the head was made, and where the upper lid rests when somebody is awake.
   In a real face the upper lid covers the top of the iris a little and the lower lid just touches it. The last number is how far the iris itself sits down. */
const LIDS = [[-5.1, .6, 2.3, 0], [-4.9, .85, 2.5, 0], [-4.4, 1.1, 2.6, 0], [-4.65, 2.6, 3, 0], [-6.4, 2.35, 2.3, -.9], [-6.9, 2.35, 1.9, -1.3]];
/* Gives a function that puts the face in shape: {movement: amount}, with the short names of PARTS in feelings.js. Costs nothing while the face holds still. */
function mover(H, g, fur, rest, S, [low, made, awake]) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, add = new Float32Array(n * 3), pairs = [], at = new Map(), last = {};
  for (let i = 0; i < n; i++) { const k = S[i * 3] + ',' + S[i * 3 + 1] + ',' + S[i * 3 + 2], j = at.get(k); if (j === undefined) at.set(k, i); else pairs.push(j, i); }
  const all = Object.entries(PARTS).flatMap(([k, unit]) => unit.includes('*') ? [[k, 'L', unit.replace('*', 'left')], [k, 'R', unit.replace('*', 'right')]] : [[k, '', unit]]).filter(a => units[a[2]]);
  // The upper lid goes to a height: down as the eye shuts, up when it opens wide, and along with the eye as it looks up or down
  const lids = (face, side, up) => { const both = k => (face[k] || 0) + (face[k + side] || 0), to = low + (awake - low + Math.max(-2.2, Math.min(1.6, up * 7))) * (1 - Math.min(1, both('shut'))) + 2.1 * both('wide') - .4 * Math.min(1, both('shut')); return to > made ? { wide: (to - made) / 2, shut: 0 } : { wide: 0, shut: (made - to) / 8.3 }; };
  return (face, gaze) => {
    const lid = { L: lids(face, 'L', gaze?.[1] || 0), R: lids(face, 'R', gaze?.[1] || 0) };
    let news = false; const now = all.map(([k, side, unit]) => { const w = k === 'wide' || k === 'shut' ? Math.min(k === 'wide' ? 2.8 : 1.12, lid[side][k]) : Math.max(0, Math.min(1.2, (face[k] || 0) + (side ? face[k + side] || 0 : 0))); if (Math.abs(w - (last[unit] || 0)) > .003 || !w !== !last[unit]) news = true; return w; }); if (!news) return false;
    add.fill(0); all.forEach(([, , unit], j) => { const w = last[unit] = now[j]; if (!w) return; const { which, by } = units[unit]; for (let i = 0; i < which.length; i++) { const o = which[i] * 3; add[o] += by[i * 3] * w; add[o + 1] += by[i * 3 + 1] * w; add[o + 2] += by[i * 3 + 2] * w; } });
    for (let i = 0; i < n * 3; i++) P.array[i] = rest[i] + add[i] * H; P.needsUpdate = true; g.computeVertexNormals();
    for (let i = 0; i < pairs.length; i += 2) { const a = pairs[i] * 3, b = pairs[i + 1] * 3, x = N.array[a] + N.array[b], y = N.array[a + 1] + N.array[b + 1], z = N.array[a + 2] + N.array[b + 2], l = Math.hypot(x, y, z) || 1; N.array[a] = N.array[b] = x / l; N.array[a + 1] = N.array[b + 1] = y / l; N.array[a + 2] = N.array[b + 2] = z / l; }
    for (const f of fur) { const { pick, layers, was } = f.userData, a = f.attributes.position.array, m = pick.length; for (let l = 0; l < layers; l++) for (let k = 0; k < m; k++) { const o = (l * m + k) * 3, i = pick[k] * 3; for (let q = 0; q < 3; q++) a[o + q] = was[o + q] + add[i + q] * H; } f.attributes.position.needsUpdate = true; }
    return true;
  };
}
/* Eyebrows and eyelashes, hair by hair. Every hair is one thin triangle that grows from a spot on the skin and goes where the skin goes, so brows lift and lashes close with the lid.
   BROWS is how each person's look: how thick, how high the arch, and how far up. The hair's spots are found once for each head. */
/* Bright colors are dye, and nobody dyes their brows: those and a beard stay brown. */
export const ownHair = c => { if (!c) return c; const { h, s, l } = new THREE.Color(c).getHSL({}, THREE.SRGBColorSpace); return s < .2 || h > .03 && h < .14 && l < .85 ? c : '#3a261a'; };
const BROWS = [[1, .7, 0], [1.1, .35, -.001], [.95, .3, .001], [.68, 1, .001], [.66, 1.05, .0005], [.7, .7, .001]], roots = [];
function bristles(H, g, who, gone, look) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = mesh.index, dice = n => { const x = Math.sin(n * 91.7 + who * 13.3) * 43758.5453; return x - Math.floor(x); };
  const near = []; if (!roots[who]) for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3; if (P[a + 2] > .03 * H && Math.abs(P[a + 1] - .012 * H) < .035 * H && Math.abs(P[a]) < .06 * H) near.push(i); }
  // the skin in front at a spot: its triangle and where in it
  const land = (x, y) => { let far = -9, hit = null; for (const i of near) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a] / H - x, ay = P[a + 1] / H - y, bx = P[b] / H - x, by = P[b + 1] / H - y, cx = P[c] / H - x, cy = P[c + 1] / H - y; const u = bx * cy - by * cx, v = cx * ay - cy * ax, w = ax * by - ay * bx; if (!(u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0)) continue; const d = u + v + w; if (!d) continue; const z = (u * P[a + 2] + v * P[b + 2] + w * P[c + 2]) / d / H; if (z > far) { far = z; hit = [a / 3, b / 3, c / 3, u / d, v / d, w / d]; } } return hit && [hit, far]; };
  if (!roots[who]) { const list = roots[who] = [], [thick, arch, up] = BROWS[who];
    for (const s of [1, -1]) {
      const n = Math.round(430 + 260 * (thick - .6));
      for (let i = 0; i < n; i++) { const t = ((i + dice(i + s)) / n) ** .92, r = dice(i * 3.1 + s) * 2 - 1, wide = .0034 * thick * Math.min(1, .6 + t * 3) * (1 - t * t * .8), x = .0105 + .0335 * t, y = .0158 + up + .0052 * arch * Math.sin(Math.min(1, t * 1.45) * Math.PI / 2) + .0018 * (1 - arch) * Math.min(1, t * 2) - .0075 * Math.max(0, t - .62) ** 1.2 * 1.6 + r * wide, h = land(s * x, y);
        const lean = .3 + 1.3 * Math.min(1, t * 4) + .55 * Math.max(0, t - .55) - r * .45 + (dice(i * 7.7) - .5) * .35, l = (.0036 + .0022 * dice(i * 5.3)) * (.8 + .4 * Math.sin(Math.min(1, t * 1.2) * Math.PI)) * (.8 + .2 * thick); if (h) list.push({ at: h[0], brow: true, dir: [s * Math.sin(lean) * l, Math.cos(lean) * l], wide: .00011 + .00006 * thick, soft: Math.max(0, .45 - t * 3) + .22 * dice(i * 2.3) }); }
      // the edge of the upper lid, column by column: the last skin before the eye shows
      const [ex, ey, ez] = EYE, L = 44; for (let i = 0; i < L; i++) { const t = (i + .5) / L, x = ex - .0098 + .0215 * t; let was = null; for (let y = ey + .0085; y > ey - .007; y -= .0003) { const dx = x - ex, dy = y - ey, r2 = BALL * BALL - dx * dx - dy * dy, h = land(s * x, y); if (h && (r2 < 0 || h[1] > ez + Math.sqrt(r2))) was = h; else if (r2 > 0 && was) { list.push({ at: was[0], side: s, t, long: (who < 3 ? .0027 : .0039) * (.55 + .75 * t) * (.8 + .4 * dice(i * 4.1)), fan: (t - .4) * 1.1 + (dice(i * 6.7) - .5) * .25, wide: .0003 }); break; } } } } }
  const list = roots[who].filter(h => !gone(h.at[0]) && !gone(h.at[1])); if (!list.length) return null;
  const p = new Float32Array(list.length * 9), q = new Float32Array(list.length * 9), c = new Float32Array(list.length * 9), G = new THREE.BufferGeometry(), tone = new THREE.Color(ownHair(look.hair) || '#2a1d16'), skin = new THREE.Color(look.skin || '#c99'), black = new THREE.Color('#0d0908');
  list.forEach((h, i) => { const k = h.brow ? tone.clone().lerp(skin, h.soft * .8) : black; for (let j = 0; j < 9; j += 3) k.toArray(c, i * 9 + j); });
  G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(q, 3)); G.setAttribute('color', new THREE.BufferAttribute(c, 3)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .01 * H, .06 * H), .08 * H);
  const follow = () => { list.forEach((h, i) => { const [a, b, d, u, v, w] = h.at, o = i * 9, mixed = (A, k) => A[a * 3 + k] * u + A[b * 3 + k] * v + A[d * 3 + k] * w, x = mixed(P, 0), y = mixed(P, 1), z = mixed(P, 2); let nx = mixed(N, 0), ny = mixed(N, 1), nz = mixed(N, 2), tx, ty, tz, sx, sy, sz;
    if (h.brow) { const [dx, dy] = h.dir, up = -(dx * nx + dy * ny) / Math.max(.25, nz), l = Math.hypot(dx, dy); tx = dx * H; ty = dy * H; tz = up * H; tx += nx * .0004 * H; ty += ny * .0004 * H; tz += nz * .0004 * H; sx = dy / l; sy = -dx / l; sz = 0; }
    else { let ox = x - h.side * EYE[0] * H, oy = y - EYE[1] * H, oz = z - EYE[2] * H; const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l; const ux = -ox * oy, uy = 1 - oy * oy, uz = -oz * oy, ul = Math.hypot(ux, uy, uz) || 1, f = Math.sin(h.fan) * h.side, L = h.long * H; tx = (ox * .8 + ux / ul * .5 + f * .75) * L; ty = (oy * .8 + uy / ul * .5) * L; tz = (oz * .8 + uz / ul * .5) * L; sx = 1; sy = 0; sz = -ox / Math.max(.3, oz); nx = 0; ny = .6; nz = .8; }
    // both sides of the face wind the same way, or the light would hit one brow from behind
    const e = h.wide * H * ((sy * tz - sz * ty) * nx + (sz * tx - sx * tz) * ny + (sx * ty - sy * tx) * nz > 0 ? -1 : 1), off = .0002 * H; p[o] = x + sx * e + nx * off; p[o + 1] = y + sy * e + ny * off; p[o + 2] = z + sz * e + nz * off; p[o + 3] = x - sx * e + nx * off; p[o + 4] = y - sy * e + ny * off; p[o + 5] = z - sz * e + nz * off; p[o + 6] = x + tx; p[o + 7] = y + ty; p[o + 8] = z + tz; for (let j = 0; j < 9; j += 3) { q[o + j] = nx; q[o + j + 1] = ny; q[o + j + 2] = nz; } }); G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true; };
  follow(); return { g: G, follow };
}
export const bristleOf = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide });

/* The eyes and what is behind the lips, in one piece that moves by itself: `u.gaze` turns the eyes [left, up] in radians, `u.squint_` turns them to the nose,
   and `u.jaw` is how far the mouth is open. `kind` tells the parts apart: 0 the eyes, 1 upper teeth and the dark of the mouth, 2 what hangs on the jaw. */
const EYE = [.0244, .0044, .0547], BALL = .0142;
export function makeEyes(H, seam, mouth = true) { // no teeth behind a mask
  const P = [], N = [], C = [], K = [], I = [], put = (g, kind, color, dx = 0, dy = 0, dz = 0) => { const p = g.attributes.position, m = g.attributes.normal, from = P.length / 3, c = new THREE.Color(), x = g.index || { count: p.count, getX: i => i }; for (let i = 0; i < p.count; i++) { P.push((p.getX(i) + dx) * H, (p.getY(i) + dy) * H, (p.getZ(i) + dz) * H); N.push(m.getX(i), m.getY(i), m.getZ(i)); c.set(typeof color === 'function' ? color() : color); C.push(c.r, c.g, c.b); K.push(kind); } for (let i = 0; i < x.count; i++) I.push(from + x.getX(i)); };
  for (const s of [1, -1]) put(new THREE.SphereGeometry(BALL, 20, 14).rotateX(Math.PI / 2), 0, '#fff', s * EYE[0], EYE[1], EYE[2]);
  if (mouth) { const [, y, z, room = .034] = seam, low = Math.min(1, room / .034);
  /* Teeth, one by one along the arch: [how wide, how long]. Each is rounded, a little uneven, and darker toward the back. The edge of the upper ones sits just behind the lower lip, as in a real mouth. */
  const ROW = { up: [[.0066, 1], [.0053, .88], [.0059, 1], [.0052, .86], [.0052, .8], [.0066, .74]], down: [[.0042, .92], [.0046, .94], [.0054, 1], [.0052, .9], [.0052, .84], [.0066, .76]] };
  const tooth = (kind, s, from, w, edge, root, R, D, dz, n) => { const g = new THREE.PlaneGeometry(1, 1, 6, 6), p = g.attributes.position, off = (Math.sin(n * 7.3 + s * 2.1) * .00022), out = kind === 1 ? 1 : -1;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = kind === 1 ? p.getY(i) + .5 : .5 - p.getY(i), corner = Math.max(0, Math.abs(u) - .55) / .45, a = s * (from + (u * s * .496 + .5) * w * (1 - .12 * v)) / R, bulge = .0011 * (1 - u * u) * (.5 + .5 * Math.sin((v * .8 + .25) * Math.PI)) - .0008 * v, yy = edge + (root - edge) * v + out * (corner * corner * .0006 * (1 - v) ** 3) + off * (1 - v); p.setXYZ(i, Math.sin(a) * (R + bulge), yy, (Math.cos(a) - 1) * D + bulge * Math.cos(a)); }
    if (kind !== 1) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } g.computeVertexNormals(); const back = Math.min(1, (from + w / 2) / .03); const k = (1 - .62 * back ** 1.6) * (1 - .05 * Math.abs(Math.sin(n * 3.7))); put(g, kind, () => new THREE.Color(.83 * k, .775 * k, .67 * k), 0, y, z + dz); };
  for (const s of [1, -1]) { let a = 0; ROW.up.forEach(([w, l], n) => { tooth(1, s, a, w, -.0027 + (1 - l) * .0022, .0082, .0205, .0215, -.0052, n); a += w; }); a = 0; ROW.down.forEach(([w, l], n) => { tooth(2, s, a, w, (-.0042 - (1 - l) * .0014) * (.4 + .6 * low), -.0098 * low, .0186, .02, -.0075, n + 6); a += w; }); }
  for (const [kind, h, r] of [[1, .0104, .0036], [2, -.0112 * low, .0036 * low * low]]) put(new THREE.TorusGeometry(.0195, r, 6, 24, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 1.02), kind, '#8d3d3e', 0, y + h, z - .027 - (1 - low) * .012);
  put(new THREE.SphereGeometry(1, 16, 10).scale(.0135, .0046, .0165), 2, '#a4504f', 0, y - .0058 * low, z - .0205); // the tongue
  { const g = new THREE.SphereGeometry(1, 20, 14).scale(.0245, .0155 * (.45 + .55 * low), .0245), x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; put(g, 3, '#3a1210', 0, y + .001, z - .0315); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['kind', K, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); return g;
}
export function eyesOf(look, H) {
  const u = { gaze: { value: new THREE.Vector2() }, sits: { value: LIDS[Math.max(0, PEOPLE.indexOf(look.head))][3] / 14.2 }, squint_: { value: 0 }, jaw: { value: 0 }, lips: { value: 0 }, iris: { value: new THREE.Color(look.iris || ['#6b4527', '#5f7f92', '#5e3d24', '#64422a', '#66785a', '#5c3a22'][Math.max(0, PEOPLE.indexOf(look.head))]) }, tall: { value: H } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;uniform float jaw,tall;varying float vKind;varying vec3 vBall;').replace('#include <begin_vertex>', `#include <begin_vertex>
vKind=kind;vBall=normal;
if(kind>1.5&&kind<2.5){ transformed.y-=jaw*.0235*tall;transformed.z-=jaw*.0165*tall; }if(kind>2.5&&position.y<0.)transformed.y-=jaw*.024*tall*step(normal.y,.2);`).replace('#include <common>', '#include <common>\nvarying float vSide;').replace('vKind=kind;', 'vKind=kind;vSide=sign(position.x);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKind,vSide;varying vec3 vBall;uniform vec2 gaze;uniform float squint_,sits,lips;uniform vec3 iris;').replace('#include <color_fragment>', `#include <color_fragment>
float wet_=0.,cornea_=0.;vec3 bent_=vec3(0.);if(vKind<.5){ vec3 b=normalize(vBall);float yaw=gaze.x*.74-squint_*vSide*.34,up=gaze.y*.74+sits;vec3 at=vec3(sin(yaw)*cos(up),sin(up),cos(yaw)*cos(up));float r=acos(clamp(dot(b,at),-1.,1.)),w=fwidth(r);
 vec3 side=normalize(cross_(vec3(0.,1.,0.),at)),over=cross_(at,side);float a=atan(dot(b,over),dot(b,side)),ray=.5+.5*sin(a*31.+sin(a*9.)*2.6),fine=.5+.5*sin(a*67.+sin(a*13.)*4.);
 float edge=acos(clamp(b.z,-1.,1.));vec3 white=mix(vec3(.53,.475,.425),vec3(.42,.25,.215),smoothstep(.45,1.,edge));white*=1.-.16*smoothstep(.35,.9,edge);
 { float in_=-b.x*vSide,va=atan(b.y,b.x)*9.+sin(b.x*160.)*.9+sin(b.y*130.)*.7,vein=pow(.5+.5*sin(va*2.3+sin(va*.7)*2.),14.)*smoothstep(.5,1.,edge)*(.35+.65*fract(sin(floor(va*.37)*12.9)*43758.5)); // a few fine veins toward the corners, and the pink corner by the nose
  white=mix(white,vec3(.5,.2,.18),.3*vein);white=mix(white,vec3(.5,.26,.23),smoothstep(.62,.82,in_)*smoothstep(.3,.0,abs(b.y+.1))); }
 vec3 col=iris*mix(.38,.8,mix(ray,fine,.45)*smoothstep(.13,.24,r));col=mix(col,iris*vec3(1.5,1.2,.85),.45*(1.-smoothstep(.13,.21,r)));col*=1.+.45*dot(normalize(b-at+1e-4),vec3(0.,-1.,0.))*smoothstep(.1,.3,r);col*=mix(1.,.3,smoothstep(.28,.352,r));
 // Dark iris rim and a finer ring at the pupil, softened at distance.
 col*=1.-.42*smoothstep(.29-w,.35+w,r);
 col*=.83+.17*smoothstep(.14-w,.21+w,r);
 diffuseColor.rgb=mix(col,white,smoothstep(.335-w,.375+w,r));diffuseColor.rgb*=smoothstep(.125-w,.145+w,r)*.985+.015;
 diffuseColor.rgb*=mix(1.,.24,smoothstep(-.08,.3,b.y))*mix(1.,.55,smoothstep(.1,.42,-b.y));wet_=1.;cornea_=1.-smoothstep(.3,.42,r);bent_=(b-at)*cornea_; }
if(vKind>.5&&vKind<2.5)diffuseColor.rgb*=.9*mix(.09,1.,lips);if(vKind>2.5)diffuseColor.rgb*=.5;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,mix(.34,.13,cornea_),wet_);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS > 0
if(wet_>.5){ vec3 eye_=normalize(vViewPosition),n_=normalize(normal+(viewMatrix*vec4(bent_,0.)).xyz*.9),r_=reflect(-eye_,n_);float sky_=smoothstep(.955,.985,dot(r_,normalize(vec3(-.32,.5,.8))));reflectedLight.indirectSpecular*=mix(.35,1.,cornea_);reflectedLight.indirectSpecular+=hemisphereLights[0].skyColor*(.5*sky_*cornea_+.003); } // the white is moist, not a mirror of the sky
#endif`).replace('void main() {', 'vec3 cross_(vec3 a,vec3 b){ return vec3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x); }\nvoid main() {');
  }; m.customProgramCacheKey = () => 'eyes'; m.userData.u = u; return m;
}

/* The neck. Its lower end stays on the shoulders and its upper end goes with the head, so it turns and bends like one. `bend`: where the resting head is, seen from the head now. */
function bends(s, bend) {
  if (!bend) return; s.uniforms.neckBend = bend; // On the side the head tips towards, the skin goes with the head and into the collar, or it would stick out as a ledge
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float nape;uniform mat4 neckBend;\nfloat held(){ if(nape<=0.)return 0.;return nape*(1.-clamp(-2.2*dot(normalize(position.xz+1e-5),neckBend[1].xz),0.,1.)); }')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float h_=held();if(h_>0.)transformed=mix(transformed,(neckBend*vec4(transformed,1.)).xyz,h_); }')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float h_=held();if(h_>0.)objectNormal=normalize(mix(objectNormal,mat3(neckBend)*objectNormal,h_)); }');
}
export const napeShade = bend => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => bends(s, bend); m.customProgramCacheKey = () => 'nape'; return m; };
// `soft`: hair grows on this head, so the scalp under it is as dark as its roots.
export function skinOf(look, soft, bend, lite) {
  const m = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 1, metalness: 0 }), who = PEOPLE.indexOf(look.head), u = { grown: { value: soft ? 1 : 0 }, stubble: { value: look.face === 'beard' ? .9 : who < 3 ? .5 : 0 }, hairs: { value: new THREE.Color(look.hair || '#2a1d16') } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { face: { value: picture }, patches: { value: patches() }, tall: { value: look.H || 1 } }); bends(s, bend);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear;attribute float deep;attribute vec2 cave;varying float vOpen,vDeep,vHair;varying vec2 vFace,vCave;varying vec3 vSpot,vTurn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCave=cave;vSpot=position;vTurn=normal;vOpen=wear.x;vHair=wear.z;vDeep=deep;vFace=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOpen,vDeep,vHair;varying vec2 vFace,vCave;varying vec3 vSpot,vTurn;uniform sampler2D face;uniform float stubble,grown,tall;uniform vec3 hairs;')
      .replace('#include <color_fragment>', `#include <color_fragment>
if(vDeep>7.5)discard;
#ifdef NECK
{ vec3 n_=vSpot/tall;if(n_.y<-.1145+.027*pow(sin(abs(atan(n_.x,n_.z-.005))*.5),1.5)-.009*smoothstep(2.1,2.9,abs(atan(n_.x,n_.z-.005))))discard; } // the skin ends in one clean line along the collar
#endif
vec2 fx=dFdx(vFace),fy=dFdy(vFace),half_=vec2(.5,1.);float u_=clamp(fract(vFace.x),.002,.998);vec3 tint_=textureGrad(face,vec2(u_*.5,vFace.y),fx*half_,fy*half_).rgb*2.;
vec2 at_=vec2(.5+u_*.5,vFace.y);vec3 more_=textureGrad(face,at_,fx*half_,fy*half_).rgb;
diffuseColor.rgb*=pow(tint_,vec3(1.25));diffuseColor.rgb=mix(diffuseColor.rgb,hairs,more_.b*mix(stubble*.62,.5*vHair,step(.652,vFace.y)));
if(grown>.5){ vec2 q_=vFace*vec2(620.,150.);float r_=fract(sin(dot(floor(q_),vec2(12.98,78.23)))*43758.5),near_=1.-smoothstep(.4,1.2,max(fwidth(vFace.x)*620.,fwidth(vFace.y)*150.)); // the first fine hairs at the edge are drawn on the skin
 float edge_=smoothstep(.02,.62,vHair+(r_-.5)*.5*near_*smoothstep(.0,.2,vHair));diffuseColor.rgb=mix(diffuseColor.rgb,hairs*.5,.94*edge_); }
// Fine pigmentation is fixed to the face UVs and fades out before it aliases.
vec2 skinCell=floor(vFace*vec2(440.,510.));
vec3 dots=fract(skinCell.xyx*vec3(.1031,.1030,.0973));
dots+=dot(dots,dots.yzx+33.33);
float pores=(fract((dots.x+dots.y)*dots.z)-.5)*(1.-smoothstep(.00055,.0027,max(length(fx),length(fy))));
diffuseColor.rgb*=1.+pores*.052;
diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.94,.91),smoothstep(.35,.95,more_.g)*.5);
// Shade gathers in every fold, warm as it does in skin: nostrils, the corners of the eyes and mouth, the inside of the ear. What stands out catches a little more light.
float fold_=clamp(smoothstep(.00015,.0013,vCave.x)*.55+smoothstep(.0008,.0042,vCave.y)*.32,0.,.8),ridge_=smoothstep(.0003,.0022,-vCave.x);
diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.31,.27),fold_)*(1.+.05*ridge_);
float lip_=smoothstep(.66,.78,more_.g);diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.75,.74),lip_*.7);
float open_=smoothstep(.0,.8,vOpen);diffuseColor.rgb*=mix(vec3(.34,.2,.17),vec3(1.),open_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.045,.04),smoothstep(3.,6.,vDeep));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(.97-more_.g*.58+pores*.07-.1*ridge_+.1*fold_-.08*lip_,.4,.92);')
      .replace('#include <normal_fragment_maps>', `{ vec2 e_=vec2(1./1024.,1./512.);float h0=more_.r,hx=textureGrad(face,at_+vec2(e_.x,0.),fx*half_,fy*half_).r-h0,hy=textureGrad(face,at_+vec2(0.,e_.y),fx*half_,fy*half_).r-h0;
normal=press(normal,vec2(-hx,-hy)*mix(1.5,2.6,smoothstep(.72,.8,more_.g)),fx,fy);
#ifndef LITE
vec2 px_,py_;vec4 fine_=lay(7.,.021,vSpot,vTurn,px_,py_);normal=press(normal,(fine_.rg-.502)*.42*(1.-.5*more_.b),px_,py_);
#endif
}`)
      .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY)
      // Light goes a little way into skin and comes out red, which softens the edge of every shadow
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float w_=dot(normalize(vNormal),directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.055,.018,.01)*smoothstep(-.35,.05,w_)*(1.-smoothstep(.05,.6,w_)); }
#endif
// Skin is matt at a glancing look: without this every edge of a dark face had a pale frosted rim
reflectedLight.indirectSpecular*=.42;`); shine(s); };
  m.defines = { ...m.defines, ...lite && { LITE: 1 }, ...bend && { NECK: 1 } }; m.customProgramCacheKey = () => bend ? 'skin' : 'skin alone'; return m;
}
/* Hair is many thin layers with holes in them: each strand is a dot that gets smaller toward its tip. */
export function furOf(tone, curl = 0, bend) {
  const m = new THREE.MeshStandardMaterial({ color: tone, roughness: .75, metalness: 0, side: THREE.DoubleSide }); m.defines = { ...m.defines, CURL: curl.toFixed(2), FINE: curl > .3 ? 'vec2(300.,155.)' : 'vec2(520.,200.)' };
  m.onBeforeCompile = s => { bends(s, bend);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear;varying vec3 vWear;varying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear=wear;vFace=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWear;varying vec2 vFace;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q=vFace*FINE;float t=vWear.x;q+=vec2(sin(q.y*.55+floor(q.x*.2)*1.7+t*3.)*(.5+CURL*1.6),t*(1.6-CURL)+cos(q.x*.4)*CURL);vec2 i=floor(q),f=fract(q)-.5;float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),far=smoothstep(.35,1.1,max(fwidth(vFace.x)*FINE.x,fwidth(vFace.y)*FINE.y));
  f+=(vec2(r,fract(r*17.3))-.5)*.5;float keep=mix(step(length(f),.62*(1.-t*.72)*smoothstep(0.,.35,vWear.y)*(.65+.5*r)),step(t*.9+.05,vWear.y*(.75+.25*r)),far);if(t>.3&&abs(dot(normalize(vNormal),normalize(vViewPosition)))<.16+.22*t)keep=0.;if(keep<.5)discard; // the outline stays clean
  float pale=smoothstep(.05,.45,dot(diffuse,vec3(.3,.6,.1)));diffuseColor.rgb*=mix(mix(.32,.66,pale),mix(1.25,1.1,pale),t)*mix(.7+.6*r,.86+.24*r,pale)*mix(.6,1.,vWear.z); }`); shine(s); };
  m.customProgramCacheKey = () => 'fur'; return m;
}
