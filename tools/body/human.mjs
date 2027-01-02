/* Builds the rider's body from a real human one: `node tools/body/human.mjs <folder>` writes public/cloth/body.cloth.
   The shape is MakeHuman's base figure (hm08) with its young adult shapes. Those files are in the public domain (CC0, released September 2020 by Data Collection AB,
   Joel Palmius and Jonas Hauquier), so the result may be shared in this repository and in the game. The folder is where they are kept; missing ones are fetched.
   The figure is taken by its own joints, stood in the pose the clothes are cut in, and given the rider's bones. Then it is taken back through shape.js, so that a
   rider with every slider in the middle ends up with exactly this body. The part under the base layer is drawn as snug cloth, not as skin. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as THREE from '../../public/vendor/three-0.170.0.module.min.js';
import { reshape, bonesOf, cutBones, figure, HUMAN, CUT, NARROW } from '../../public/shape.js'; import { bindPose } from '../../public/rider.js'; import { pack } from './pack.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), box = process.argv[2]; if (!box) throw Error('Which folder keeps the MakeHuman files?');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const FROM = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'; fs.mkdirSync(box, { recursive: true });
const get = async f => { const at = path.join(box, path.basename(f)); if (!fs.existsSync(at)) { const r = await fetch(FROM + f); if (!r.ok) throw Error(f + ' ' + r.status); fs.writeFileSync(at, await r.text()); } return fs.readFileSync(at, 'utf8'); };

/* ---- the figure ---- a sporty young adult, between a man and a woman, a bit more muscle than usual */
const V = [], faces = []; let group = ''; for (const l of (await get('3dobjs/base.obj')).split('\n')) { const w = l.trim().split(/\s+/); if (w[0] === 'v') V.push(w.slice(1, 4).map(Number)); else if (w[0] === 'g') group = w[1]; else if (w[0] === 'f' && group === 'body') faces.push(w.slice(1).map(x => parseInt(x) - 1)); }
const push = async (f, k) => { for (const l of (await get(`targets/macrodetails/${f}.target`)).split('\n')) { if (l[0] === '#') continue; const w = l.trim().split(/\s+/); if (w.length === 4) for (let i = 0; i < 3; i++) V[w[0]][i] += k * w[i + 1]; } };
for (const [s, k] of [['male', .78], ['female', .22]]) { for (const c of ['caucasian', 'asian', 'african']) await push(`${c}-${s}-young`, k / 3); await push(`universal-${s}-young-averagemuscle-averageweight`, k * .15); await push(`universal-${s}-young-maxmuscle-averageweight`, k * .85); await push(`proportions/${s}-young-averagemuscle-averageweight-idealproportions`, k * .6); }
const skel = JSON.parse(await get('rigs/default.mhskel')), hung = JSON.parse(await get('rigs/default_weights.mhw')).weights;
const used = new Set(faces.flat()); let lo = 9e9, hi = -9e9; for (const i of used) { lo = Math.min(lo, V[i][1]); hi = Math.max(hi, V[i][1]); }
const tall = hi - lo, joint = n => { const l = skel.joints[n + '____head']; return new THREE.Vector3(...[0, 1, 2].map(k => l.reduce((t, i) => t + V[i][k], 0) / l.length / tall)); };
const hipJ = joint('upperleg01.L'), at = i => new THREE.Vector3(V[i][0] / tall, V[i][1] / tall, V[i][2] / tall);

/* ---- whose bone is whose ---- pelvis chest thighL thighR shinL shinR upperL upperR foreL foreR belly ribs head */
const OF = n => { const r = /\.R$/.test(n) ? 1 : 0; return /^upperleg/.test(n) ? 2 + r : /^(lowerleg|foot|toe)/.test(n) ? 4 + r : /^upperarm/.test(n) ? 6 + r : /^(lowerarm|wrist|metacarpal|finger)/.test(n) ? 8 + r : /^(clavicle|shoulder|breast|spine01|spine02)/.test(n) ? 'back' : /^(pelvis|root|spine)/.test(n) ? 'back' : /^neck/.test(n) ? 'neck' : 12; };
const W = new Map(); for (const i of used) W.set(i, {}); for (const [n, l] of Object.entries(hung)) for (const [i, w] of l) { const o = W.get(i); if (o) { const k = OF(n); o[k] = (o[k] || 0) + w; } }

/* ---- stood in the cutting pose, on the rider's own bones ---- each limb is turned from where it points to where it should, and made as long as the rider's */
const fig = figure(175, 23 * 1.75 * 1.75), one = { H: 1, g: 1, s: Object.fromEntries(Object.keys(fig.s).map(k => [k, 1])) }, R0 = { leg: .047, arm: .034, hipW: .052, sh: .1 }, L0 = cutBones(1), [L1, R1] = bonesOf(one, R0), bind0 = bindPose(L0, R0), bind1 = bindPose(L1, R1), S1 = R1.sh * 1.12;
const T = new THREE.Vector3(), limb = (a, b, to, dir, len, back = 0) => { const d = b.clone().sub(a), l = d.length(); d.divideScalar(l); const q = new THREE.Quaternion().setFromUnitVectors(d, dir); return p => { const v = T.copy(p).sub(a), along = v.dot(d); return v.addScaledVector(d, along * (len / l - 1)).applyQuaternion(q).add(to).setZ(v.z - back * (1 - ease(0, 1, along / l))).clone(); }; };
const BACK = .013; // the clothes hang on a trunk that sits evenly round its bones, so hips and belly go back a little; the thighs follow and the knees stay
const go = {}; for (const r of [0, 1]) { const s = r ? -1 : 1, side = r ? '.R' : '.L', j = n => joint(n + side), leg = new THREE.Vector3(s * Math.sin(.2), -Math.cos(.2), 0), arm = new THREE.Vector3(s * Math.sin(.85), -Math.cos(.85), 0), hip = new THREE.Vector3(s * R1.hipW, 0, 0), sho = new THREE.Vector3(s * S1, L1.sho, 0);
  go[2 + r] = limb(j('upperleg01'), j('lowerleg01'), hip, leg, L1.thigh, BACK); go[4 + r] = limb(j('lowerleg01'), j('foot'), hip.clone().addScaledVector(leg, L1.thigh), leg, L1.shin);
  go[6 + r] = limb(j('upperarm01'), j('lowerarm01'), sho, arm, L1.up); go[8 + r] = limb(j('lowerarm01'), j('wrist'), sho.clone().addScaledVector(arm, L1.up), arm, L1.fore); }
const arms = joint('upperarm01.L'), neck = joint('neck01'), nape = [[-1, -1], [0, 0], [arms.y - hipJ.y, L1.sho], [neck.y - hipJ.y, L1.torso], [1, L1.torso + 1 - (neck.y - hipJ.y)]], lift = y => { const i = nape.findIndex(n => y < n[0]), [a, b] = nape[i - 1], [c, d] = nape[i]; return b + (y - a) * (d - b) / (c - a); };
const wideAt = y => mix(R1.hipW / hipJ.x, S1 / arms.x, ease(0, .25, y)); // hips and shoulders both land on the rider's own joints
const trunk = p => { const y = p.y - hipJ.y; return new THREE.Vector3(p.x * wideAt(y), lift(y), p.z - mix(hipJ.z + BACK, arms.z, ease(.08, .26, y))); };
let pts = [...used].map(i => { const w = W.get(i), p = at(i), q = new THREE.Vector3(); let sum = 0; for (const k in w) { q.addScaledVector((go[k] || trunk)(p), w[k]); sum += w[k]; } if (sum) q.divideScalar(sum); else q.copy(trunk(p));
  const y = q.y / L1.torso, b = new Array(13).fill(0); for (const k in w) if (+k < 12) b[k] = w[k] / sum; const rest = ((w.back || 0) + (w.neck || 0) + (w[12] || 0)) / (sum || 1), b1 = ease(-.02, .26, y), b2 = ease(.24, .52, y), b3 = ease(.48, .76, y), top = ease(L1.torso - .005, L1.torso + .07, q.y);
  b[0] = rest * (1 - b1); b[10] = rest * b1 * (1 - b2); b[11] = rest * b1 * b2 * (1 - b3); b[1] = rest * b1 * b2 * b3 * (1 - top); b[12] = rest * b1 * b2 * b3 * top; return { i, q, b }; });

/* ---- only what the clothes, gloves, boots and face leave open ---- */
const on = (o, d, len, q) => q.clone().sub(o).dot(d) / len, legD = new THREE.Vector3(Math.sin(.2), -Math.cos(.2), 0), armD = new THREE.Vector3(Math.sin(.85), -Math.cos(.85), 0);
const far = ({ q, b }) => { const m = new THREE.Vector3(Math.abs(q.x), q.y, q.z), arm = b[6] + b[7] + b[8] + b[9], leg = b[2] + b[3] + b[4] + b[5], a = on(new THREE.Vector3(S1, L1.sho, 0), armD, 1, m), t = on(new THREE.Vector3(R1.hipW, 0, 0), legD, 1, m);
  return { arm, leg, a: a < L1.up ? a / L1.up : 1 + (a - L1.up) / L1.fore, t: t < L1.thigh ? t / L1.thigh : 1 + (t - L1.thigh) / L1.shin }; };
const TOP = L1.torso + .062, info = new Map(pts.map(p => [p.i, { ...p, ...far(p) }])), keep = o => o.arm > .5 ? o.a < 2.03 : o.leg > .5 ? o.t < 2.0 : o.q.y < TOP + .012 && !(o.q.z > .035 && o.q.y > L1.torso + .035);
let F = faces.filter(f => f.every(i => keep(info.get(i))));

/* ---- the base layer ---- snug cloth evens out the skin beneath it and stands a little off it */
const edge = o => Math.max((o.a - .52) * CUT.up - 1.2 * (1 - ease(0, .5, o.arm)), o.q.y + .34 * o.q.z - (L1.torso + .006 + 1.2 * o.q.x ** 2 * (o.q.z > 0 ? 1 : .3)) - .3 * o.arm);
const near = new Map(); for (const f of F) f.forEach((i, k) => { for (const j of [f[(k + 1) % f.length], f[(k + f.length - 1) % f.length]]) { if (!near.has(i)) near.set(i, new Set()); near.get(i).add(j); } });
for (const [i] of near) { const o = info.get(i); o.bare = edge(o); } const rim = new Set(); { const c = new Map(); for (const f of F) f.forEach((i, k) => { const j = f[(k + 1) % f.length], n = i < j ? i + '_' + j : j + '_' + i; c.set(n, (c.get(n) || 0) + 1); }); for (const [n, k] of c) if (k === 1) n.split('_').forEach(i => rim.add(+i)); }
const relax = (n, how) => { for (let r = 0; r < n; r++) for (const s of [.55, -.57]) { const next = new Map(); for (const [i, l] of near) { const o = info.get(i), k = rim.has(i) ? 0 : how(o); if (!k) continue; const c = new THREE.Vector3(); for (const j of l) c.add(info.get(j).q); next.set(i, o.q.clone().lerp(c.divideScalar(l.size), k * s)); } for (const [i, q] of next) info.get(i).q = q; } };
const chest = o => o.arm < .4 && o.leg < .75 ? ease(.0, -.02, o.bare) : 0; relax(8, chest);
// The two finest spots of the model on the chest are drawn over like the rest of it: everything within a hand's width settles between its neighbours.
{ const len = i => [...near.get(i)].reduce((t, j) => t + info.get(i).q.distanceTo(info.get(j).q), 0) / near.get(i).size, front = [...near.keys()].filter(i => { const { q, arm } = info.get(i); return q.z > .02 && arm < .3 && q.y > .1 && q.y < .27 && Math.abs(q.x) > .03; });
  for (const s of [1, -1]) { const tip = info.get(front.filter(i => info.get(i).q.x * s > 0).sort((a, b) => len(a) - len(b))[0]).q.clone(); console.log('spot', tip.toArray().map(v => v.toFixed(3)).join(' ')); const l = front.filter(i => info.get(i).q.distanceTo(tip) < .034); for (let r = 0; r < 400; r++) for (const i of l) { const c = new THREE.Vector3(); for (const j of near.get(i)) c.add(info.get(j).q); info.get(i).q.copy(c.divideScalar(near.get(i).size)); } } }
// Plain cloth hangs flat between the legs and across the seat, and over the chest.
const flat = o => { const x = Math.abs(o.q.x), y = o.q.y, legs = ease(.034, .012, x) * ease(.035, .005, Math.abs(y + .045)), seat = o.q.z < 0 ? ease(.05, .015, x) * ease(.07, .02, Math.abs(y + .005)) : 0, bust = o.q.z > 0 ? ease(.05, .02, Math.abs(y - L1.torso * .62)) * ease(.1, .08, x) * .8 : 0; return Math.max(legs, seat, bust) * ease(0, -.01, o.bare); };
for (let r = 0; r < 24; r++) { const next = new Map(); for (const [i, l] of near) { const o = info.get(i), k = rim.has(i) ? 0 : flat(o); if (!k) continue; const c = new THREE.Vector3(); for (const j of l) c.add(info.get(j).q); next.set(i, o.q.clone().lerp(c.divideScalar(l.size), k * .5)); } for (const [i, q] of next) info.get(i).q = q; }

function mesh(P, F) { const n = P.map(() => new THREE.Vector3()), a = new THREE.Vector3(), b = new THREE.Vector3(); for (const f of F) { a.subVectors(P[f[2]].q, P[f[0]].q); b.subVectors(P[f[3]].q, P[f[1]].q); a.cross(b); for (const i of f) n[i].add(a); } n.forEach(v => v.normalize()); return n; }
const ids = [...near.keys()], no = new Map(ids.map((i, n) => [i, n])), P0 = ids.map(i => { const { q, b, bare } = info.get(i); return { q, b, bare }; }), F0 = F.map(f => f.map(i => no.get(i)));

/* ---- back through shape.js ---- finds the point on the cutting body that ends up here */
function finish(P, F) {
  const n = mesh(P, F), off = P.map((p, i) => p.q.clone().addScaledVector(n[i], .0012 * ease(.0, -.004, p.bare))), d = P.map(p => { const l = [...p.b.keys()].sort((x, y) => p.b[y] - p.b[x]).slice(0, 4), s = l.reduce((t, i) => t + p.b[i], 0); return { bones: l, share: l.map(i => p.b[i] / s) }; });
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(P.length * 3), put = (k, a, m, z) => geo.setAttribute(k, new THREE.BufferAttribute(a, m, z)); off.forEach((q, i) => q.toArray(pos, i * 3)); put('position', pos, 3); const nn = new Float32Array(P.length * 3); n.forEach((q, i) => q.toArray(nn, i * 3)); put('normal', nn, 3); put('skinIndex', Uint8Array.from(d.flatMap(v => v.bones)), 4); put('skinWeight', Float32Array.from(d.flatMap(v => v.share)), 4); geo.setIndex([0, 1, 2]);
  let worst = 0; for (let r = 0; r < 25; r++) { const o = reshape(geo, one, L0, L1, bind0, bind1).attributes.position.array; worst = 0; off.forEach((q, i) => { for (let k = 0; k < 3; k++) { const e = q.getComponent(k) - o[i * 3 + k]; worst = Math.max(worst, Math.abs(e)); pos[i * 3 + k] += e * .8; } }); }
  const cut = P.map((p, i) => ({ q: new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), b: p.b, bare: p.bare })), cn = mesh(cut, F), len = CUT, A = new THREE.Vector3(.112, CUT.sho, 0), B = new THREE.Vector3(.052, 0, 0);
  const tri = F.flatMap(([a, b, c, e]) => { const l = (m, k) => cut[m].q.distanceTo(cut[k].q); return l(a, c) < l(b, e) ? [a, b, c, a, c, e] : [a, b, e, b, c, e]; });
  return { off: worst, P: cut.map((p, i) => ({ q: p.q.toArray(), n: cn[i].toArray() })), tri, d: d.map((v, i) => { const m = cut[i].q.clone(); m.x = Math.abs(m.x); const b = P[i].b, arm = b[6] + b[7] + b[8] + b[9], leg = b[2] + b[3] + b[4] + b[5], a = on(A, armD, len.up, m), q = 1 + (a - 1) * len.up / len.fore, t = on(B, legD, len.thigh, m), u = 1 + (t - 1) * len.thigh / len.shin; return { ...v, wear: [arm > .3 ? clamp(a < 1 ? a : q, 0, 2) : leg > .3 ? 3 + clamp(t < 1 ? t : u, 0, 2) : -1, clamp(P[i].bare, -.5, .5)] }; }) };
}
const full = finish(P0, F0), file = pack([full]); fs.writeFileSync(path.join(here, '../../public/cloth/body.cloth'), file);
console.log(`body.cloth ${(file.length / 1024).toFixed(0)} KB, ${full.P.length} points, ${full.tri.length / 3} triangles; furthest off ${full.off.toExponential(1)}`);
