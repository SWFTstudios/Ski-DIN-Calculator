/* The rider's body as one smooth surface. It is sculpted once from rounded shapes in a relaxed A-pose, then bent by bones.
   Units are metres for a rider of height H and build g (1 is average). +x is the rider's left, +z is the way the chest faces.
   The middle of the hips is the origin. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { REST } from './drape.js';
import { printOf } from './kioskprint.js';
import { SHEET } from './openfront.js';
import { STUFF, LAY, patches, shine } from './stuff.js';
import { print, lay } from './scanned.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const BONES = ['pelvis', 'chest', 'thighL', 'thighR', 'shinL', 'shinR', 'upperL', 'upperR', 'foreL', 'foreR', 'belly', 'ribs'];
/* The back bends in four places like a real one: pelvis, belly, ribs and chest. Where each one starts, from the hips (0) to the neck (1). */
export const SPINE = [0, .12, .38, .62];
export const REGIONS = ['core', 'shoulders', 'arms', 'hips', 'thighs', 'knees', 'shins', 'neck'];
const SPLAY = .2, ARM = .85; // how far the legs and arms stand away from the body in the sculpting pose
const cache = new Map();

/* How each piece is cut, in body heights. Everything is worn a few sizes up. hem: where the jacket ends, box: how far it stands off the waist, wide: the shoulders,
   sleeve: the arms. For pants, seat: how low the crotch hangs, leg: the thickness at thigh, knee, shin and cuff, long: how far the cuff drops past the ankle, stack: how deep it folds over the boot. */
export const FIT = {
  hoodie: { hem: -.105, box: .006, wide: .004, sleeve: .009 }, shell: { hem: -.145, box: .008, wide: .004, sleeve: .009 }, anorak: { hem: -.12, box: .009, wide: .004, sleeve: .009 }, puffer: { hem: -.08, box: .017, wide: .012, sleeve: .017 },
  flannel: { hem: -.135, box: .005, wide: .002, sleeve: .006 }, sherpa: { hem: -.085, box: .012, wide: .008, sleeve: .013 }, knit: { hem: -.09, box: .003, wide: .002, sleeve: .006 }
}, PANTS = {
  cargo: { seat: .03, leg: [.066, .068, .075, .086], long: 1.17, stack: .008 }, denim: { seat: .035, leg: [.067, .073, .083, .096], long: 1.2, stack: .01 }, work: { seat: .03, leg: [.066, .07, .078, .089], long: 1.18, stack: .008 },
  sherpa: { seat: .025, leg: [.067, .07, .075, .08], long: 1.12, stack: .007 }, stripe: { seat: .025, leg: [.064, .066, .071, .08], long: 1.17, stack: .008 }
}, fitOf = (cut, legs) => ({ ...(FIT[cut] || FIT.shell), ...(PANTS[legs] || PANTS.cargo) });

export function sculpt(H, g, L, R, cutOf, legsOf) {
  const F = fitOf(cutOf, legsOf), key = [H, g].map(n => n.toFixed(2)).concat(Object.values(F)).join(); if (cache.has(key)) return cache.get(key);
  const w = Math.sqrt(g), sh = R.sh * 1.12, limb = (x, y, a, l) => ({ x, y, dx: Math.sin(a), dy: -Math.cos(a), l });
  const thigh = limb(R.hipW, 0, SPLAY, L.thigh), shin = limb(thigh.x + thigh.dx * thigh.l, thigh.y + thigh.dy * thigh.l, SPLAY, L.shin), upper = limb(sh, L.torso * .88, ARM, L.up), fore = limb(upper.x + upper.dx * upper.l, upper.y + upper.dy * upper.l, ARM, L.fore);
  const on = (b, x, y) => ((x - b.x) * b.dx + (y - b.y) * b.dy) / b.l; // how far along a limb, 0 at the top joint
  // A limb with a radius that changes along it: r is a list of [where, thickness]
  const cone = (b, x, y, z, r, ox = 0, oz = 0) => { const t = clamp(on(b, x, y), r[0][0], r.at(-1)[0]); let i = 1; while (i < r.length - 1 && t > r[i][0]) i++; const k = clamp((t - r[i - 1][0]) / (r[i][0] - r[i - 1][0])), q = mix(r[i - 1][1], r[i][1], k * k * (3 - 2 * k)) * H; return Math.hypot(x - b.x - b.dx * b.l * t - ox * H, y - b.y - b.dy * b.l * t, z - oz * H) - q; };
  const egg = (x, y, z, cx, cy, cz, a, b, c) => { const p = (x - cx * H) / (a * H), q = (y - cy * H) / (b * H), r = (z - cz * H) / (c * H), l = Math.hypot(p, q, r); return (l - 1) * Math.min(a, b, c) * H * (l > 1 ? 1 : .9); };
  const T = L.torso / H, hem = F.hem, [q0, q1, q2, q3] = F.leg, bx = F.box, sl = F.sleeve;
  const field = (x0, y, z) => {
    const x = Math.abs(x0), h = y / H;
    // pelvis, glutes and legs
    let legs = egg(x, y, z, 0, .012, -.004, .094 * w, .07, .068 * g);
    legs = smin(legs, egg(x, y, z, .044 * w, -.034, -.042 * g, .054 * w, .058, .05 * g), .05 * H);
    legs = smin(legs, egg(x, y, z, .02, -.05 - F.seat, -.002, .055 * w, .05 + F.seat * .5, .068 * g), .05 * H); // the seat hangs low
    let leg = cone(thigh, x, y, z, [[0, .063 * g], [.35, q0 * g], [.8, q1 * w], [1, q1 * w]], .004, .002);
    leg = smin(leg, cone(shin, x, y, z, [[0, q1 * w], [.28, q2 * w], [.62, q2 * w], [.9, q3], [1.2, q3 * 1.02]], .004, -.006), .02 * H);
    legs = smin(legs, leg, .035 * H) - .006 * H;
    // loose cloth gathers behind the knee and over the boot
    const t = on(thigh, x, y), u = on(shin, x, y); legs -= .0022 * H * Math.sin(h * 150 + z / H * 34 + Math.sin(x / H * 40)) * ease(.8, 1, t) * ease(.4, .05, u) + F.stack * H * Math.sin(u * 27 + z / H * 11 + Math.sin(x / H * 23) * 1.3) * ease(.5, .82, u) + .004 * H * Math.sin(h * 34 + x / H * 40 + z / H * 22) * ease(.1, .5, t);
    legs = Math.max(legs, (u - F.long) * shin.l);
    // waist, ribs, shoulders, neck
    let top = egg(x, y, z, 0, T * .3, .002, .096 * w + bx, .12, .074 * g + bx * .8);
    top = smin(top, egg(x, y, z, 0, T * .66, -.002, .104 * w + bx * .7, .112, .079 * w + bx * .6), .06 * H);
    top = smin(top, egg(x, y, z, .046 * w, T * .74, .026, .052, .05, .042), .04 * H);        // chest
    top = smin(top, egg(x, y, z, .05 * w, T * .8, -.032, .05, .062, .036), .04 * H);          // shoulder blades
    top = smin(top, egg(x, y, z, sh / H * .46, T * .95, -.008, .062, .024, .034), .045 * H); // slope of the neck into the shoulder
    top = smin(top, egg(x, y, z, 0, -.05, -.006, .116 * w + bx, .13 + Math.max(0, -.1 - hem) * 1.3, .1 * g + bx * .8), .06 * H);           // jacket over the hips
    let arm = cone(upper, x, y, z, [[0, .043 * w + sl * .5], [.35, .041 * w + sl * .8], [1, .037 * w + sl]]);
    arm = smin(arm, cone(fore, x, y, z, [[0, .037 * w + sl], [.3, .037 * w + sl], [.8, .036 + sl], [1.02, .03 + sl * .5]]), .02 * H);
    arm = Math.max(arm, (on(fore, x, y) - .99) * fore.l); // open at the wrist
    top = smin(top, arm, .028 * H) - .01 * H;
    const e = on(fore, x, y); top -= .002 * H * (Math.sin((x + y) / H * 150) * ease(.7, 1, on(upper, x, y)) * ease(.45, .1, e) + 3.2 * Math.sin(e * 25 + z / H * 20) * ease(.35, .75, e) * ease(sh * 1.2, sh * 1.6, x) + Math.sin(h * 130 + x / H * 40) * ease(.13, .05, h) * ease(-.03, .02, h) + 2 * Math.sin(h * 62 + Math.sin(x / H * 26 + z / H * 12) * 1.6) * ease(.17, .02, h) * ease(hem, hem + .05, h));
    top = Math.max(top, hem * H - y);
    const neck = Math.max(egg(x, y, z, 0, T + .04, .004, .045, .064, .048), -(y - T * .9 * H));
    return [Math.min(top, neck), legs, neck < top];
  };
  /* Surface nets: find the cells the surface passes through, put one point in each, and join neighbours. */
  const s = .0145 * H, lo = [-.44 * H, -.575 * H, -.175 * H * Math.max(1, g)], N = [Math.ceil(.88 * H / s), Math.ceil((L.torso + .645 * H) / s), Math.ceil(.35 * H * Math.max(1, g) / s)], id = (i, j, k) => i + (N[0] + 1) * (j + (N[1] + 1) * k);
  const D = new Float32Array((N[0] + 1) * (N[1] + 1) * (N[2] + 1));
  // Most of the box is air or deep inside, so look at blocks of points first and only measure the ones near the surface.
  const B = 4, near = s * 4.2 + .014 * H;
  for (let K = 0; K <= N[2]; K += B) for (let J = 0; J <= N[1]; J += B) for (let I = 0; I <= N[0]; I += B) {
    const [m, n] = field(lo[0] + (I + 1.5) * s, lo[1] + (J + 1.5) * s, lo[2] + (K + 1.5) * s), far = Math.min(m, n), skip = Math.abs(far) > near;
    for (let k = K; k < K + B && k <= N[2]; k++) for (let j = J; j < J + B && j <= N[1]; j++) for (let i = I; i < I + B && i <= N[0]; i++) { if (skip) { D[id(i, j, k)] = far; continue; } const [a, b] = field(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s); D[id(i, j, k)] = Math.min(a, b); }
  }
  const P = [], cell = new Int32Array(D.length).fill(-1), quads = [], corner = []; for (let c = 0; c < 8; c++) corner.push([c & 1, c >> 1 & 1, c >> 2]);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
    const v = corner.map(([a, b, c]) => D[id(i + a, j + b, k + c)]); let n = 0, m = [0, 0, 0]; if (v.every(d => d < 0) || v.every(d => d >= 0)) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && v[a] < 0 !== v[a | b] < 0) { const t = v[a] / (v[a] - v[a | b]); corner[a].forEach((q, x) => m[x] += q + (corner[a | b][x] - q) * t); n++; }
    cell[id(i, j, k)] = P.length; P.push([lo[0] + (i + m[0] / n) * s, lo[1] + (j + m[1] / n) * s, lo[2] + (k + m[2] / n) * s]);
  }
  for (let k = 1; k < N[2]; k++) for (let j = 1; j < N[1]; j++) for (let i = 1; i < N[0]; i++) { const d = D[id(i, j, k)] < 0;
    for (const [e, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if (D[id(i + e[0], j + e[1], k + e[2])] < 0 === d) continue;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([m, n]) => cell[id(i - a[0] * m - b[0] * n, j - a[1] * m - b[1] * n, k - a[2] * m - b[2] * n)]); quads.push(d ? q : q.reverse()); } }
  const pos = [], nor = [], si = [], sw = [], col = [], part = [], cloth = [], wear = [];
  for (const [x, y, z] of P) {
    const e = s * .7, f = (a, b, c) => { const q = field(a, b, c); return Math.min(q[0], q[1]); }, nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1;
    pos.push(x, y, z); nor.push(nx / l, ny / l, nz / l);
    const ax = Math.abs(x), right = x < 0 ? 1 : 0, [a, b, isNeck] = field(x, y, z), isTop = a < b, h = y / H, _ = cloth.push(clamp((h - hem - .008) / .016, -1, 1)), t = on(thigh, ax, y), u = on(shin, ax, y), v = on(upper, ax, y), q = on(fore, ax, y), W = new Float32Array(BONES.length);
    const off = Math.abs((ax - upper.x) * upper.dy - (y - upper.y) * upper.dx), arm = isTop ? ease(-.12, .26, v) * ease(.1 * H, .07 * H, off) * ease(sh * .5, sh * .92, ax) : 0, elbow = ease(-.17, .17, q);
    const leg = mix(ease(.03, .34, t) * ease(.012, -.05, h), isTop ? .62 * ease(.015, hem + .015, h) : ease(.1, .48, t) * ease(-.045, -.115, h), ease(.01 * H, -.05 * H, z)), // the seat stays with the pelvis
      knee = ease(-.16, .16, u), up = h / T, b1 = ease(-.02, .26, up), b2 = ease(.24, .52, up), b3 = ease(.48, .76, up);
    W[6 + right] = arm * (1 - elbow); W[8 + right] = arm * elbow; const rest = 1 - arm; W[2 + right] = rest * leg * (1 - knee); W[4 + right] = rest * leg * knee; const back = rest * (1 - leg); W[0] = back * (1 - b1); W[10] = back * b1 * (1 - b2); W[11] = back * b1 * b2 * (1 - b3); W[1] = back * b1 * b2 * b3;
    // seen from between the legs, both thighs share the middle
    const share = (isTop ? .07 : .03) * H; if (ax < share) { const m = W[2 + right] * .5 * (1 - ease(0, share, ax)); W[2 + right] -= m; W[3 - right] += m; }
    const best = [...W.keys()].sort((m, n) => W[n] - W[m]).slice(0, 4), sum = best.reduce((n, i) => n + W[i], 0) || 1; si.push(...best); sw.push(...best.map(i => W[i] / sum));
    // Where the point is on its garment: how far down the leg or arm (0 to 2), and which way it faces round that limb. The material draws pockets, seams and folds from this.
    const legSide = (ax - thigh.x - .004 * H - thigh.dx * thigh.l * t) / (q1 * H * 1.08), down = isTop ? (arm > .3 ? clamp(v) + clamp(q, 0, 1.1) : 0) : clamp(t) + clamp(u / F.long * 1.05, 0, 1.1); wear.push(down, isTop ? x / H : legSide, isTop ? arm : z / (q1 * H * 1.08));
    part.push(isNeck ? 7 : isTop ? (arm > .72 ? 2 : h > T * .62 ? 1 : h > .045 ? 0 : 3) : u > .22 ? 6 : t > .74 ? 5 : t > .24 && h < -.07 ? 4 : 3);
    const seam = isTop ? (h < hem + .014 ? .84 : 1) * (q > .84 && arm > .7 ? .86 : 1) : (u > F.long - .04 ? .8 : 1) * mix(1, .7, ease(-.03, -.09, h) * ease(.03 * H, 0, ax)), under = .88 + .12 * clamp(ny / l + 1); col.push(seam * under, seam * under, seam * under);
  }
  // Triangles are grouped by body part so one part can light up on its own. `cloth` is above 0 on the jacket and below 0 on the
  // pants, which lets the material draw the hem as a clean line instead of following the triangles.
  const groups = new Map();
  for (const q of quads) for (const tri of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const k = part[tri[0]]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(...tri); }
  const geo = new THREE.BufferGeometry(), idx = [], kinds = []; geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('cloth', new THREE.Float32BufferAttribute(cloth, 1)); geo.setAttribute('wear', new THREE.Float32BufferAttribute(wear, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  for (const [k, list] of groups) { geo.addGroup(idx.length, list.length, kinds.length); for (const i of list) idx.push(i); kinds.push(REGIONS[k]); }
  geo.setIndex(idx);
  // Where each bone sits in the sculpting pose. A bone's own -Y runs down the limb.
  const at = (b, s) => new THREE.Matrix4().makeRotationZ(s * (b === thigh || b === shin ? SPLAY : ARM)).setPosition(s * b.x, b.y, 0), I = () => new THREE.Matrix4();
  const bind = [I(), I(), at(thigh, 1), at(thigh, -1), at(shin, 1), at(shin, -1), at(upper, 1), at(upper, -1), at(fore, 1), at(fore, -1), ...[SPINE[1], SPINE[2]].map(n => I().setPosition(0, n * L.torso, 0))];
  const made = { geo, kinds, bind }; cache.set(key, made); if (cache.size > 12) { const first = cache.keys().next().value; cache.delete(first); }
  return made;
}

/* What the clothes are made of. Everything is worked out per pixel from the sculpting pose, so folds, seams and prints stay put when the rider moves.
   The numbers behind each cut, pair of pants and print are below. `air` is the wind in the cloth: how hard it flaps, which way it trails, and the time. */
const CUTS = { shell: 0, hoodie: 1, puffer: 2, knit: 3, anorak: 4, flannel: 5, sherpa: 6 }, LEGS = { cargo: 0, camo: 1, stripe: 2, denim: 3, work: 4, bibs: 5, sherpa: 6, plain: 7 }, PRINTS = { none: 0, dye: 1, bones: 2, cow: 3, block: 4, crew: 5, peaks: 6, aurora: 7, leopard: 8, ice: 9, camo: 10 };
const CLOTH = `#define HOODED (.29+max(0.,abs(vRest.x)-.09)*.3)
uniform vec3 jacket,pants,second;uniform float cut,legs,print,tall,within,hem,bibbed;uniform sampler2D mark;uniform vec4 under;varying float vCloth;varying vec3 vWear,vRest;
#define CUT(n) (abs(cut-n)<.5)
#define LEG(n) (abs(legs-n)<.5)
#define PRINT(n) (abs(print-n)<.5)
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float band(float d,float w){return 1.-smoothstep(w*.5,w,abs(d));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float lineAt=0.,tone=1.;
// Near the hem the pants' own numbers bleed in, so sleeves only count above it.
float sleeve(){return vCloth>0.&&vRest.y<.01?0.:vWear.z;}
float curl(vec3 p){float far=smoothstep(.35,1.2,fwidth(p.y)*150.);return mix(abs(n3(p*105.)-.5)*1.3+n3(p*190.)*.35,.5,far);} // the nap of a fleece, which blurs out with distance
// Bibs carry the pants up over the chest and back, with a strap over each shoulder.
float bib(){ if(!LEG(5.)||vCloth<0.||sleeve()>.35)return 0.;float m=abs(vRest.x),y=vRest.y,f=step(0.,vRest.z);
  float top=mix(.085,.15,f)-smoothstep(.055,.1,m)*mix(0.,.075,f);return max(1.-smoothstep(-.001,.001,y-top),band(m-.05,.02)); }
// How high the cloth stands off the body, in body heights. Sets the darker lines of seams and zips on the way.
float drape(){
  vec3 p=vRest;float side=clamp(p.x*16.,-1.,1.),y=0.;lineAt=0.;tone=1.;
  if(vCloth<0.){
    float d=vWear.x,out_=vWear.y,front=vWear.z,rag=n3(p*vec3(26.,15.,26.)+side*9.);
    float knee=exp(-pow((d-1.02)*4.,2.)),stack=smoothstep(1.55,1.9,d);
    y+=(n3(vec3(p.x*34.,p.y*13.+p.x*18.*side,p.z*34.))-.5)*.011*FOLD;                                 // long soft folds down the leg
    y+=knee*(.5+.5*sin((p.y+abs(front)*.012)*230.+rag*7.))*.0042*(1.2-front*.6)*FOLD;       // creases round the knee
    y+=stack*(.5+.5*sin(d*46.+rag*6.+front*1.2))*.0062*FOLD;                                            // cuffs stacking on the boot
    vec2 q=vec2(front*.95,(d-.62)*3.5);float edge=box(q,vec2(.62,.62),.12),pocket=step(.25,out_)*(LEG(0.)||LEG(1.)||LEG(5.)?1.:0.);  // cargo pocket on the outside of the thigh
    y+=pocket*(1.-smoothstep(-.05,.03,edge))*.0045;float flap=box(q-vec2(0.,-.42),vec2(.66,.2),.06);y+=pocket*(1.-smoothstep(-.03,.03,flap))*.003;
    lineAt=max(lineAt,pocket*max(band(edge,.05),band(flap,.05)*.8));
    lineAt=max(lineAt,band(front+.1,.045)*step(.3,out_)*.5*step(.95,d));                            // side seam
    float patch_=LEG(0.)||LEG(1.)||LEG(4.)||LEG(5.)?1.:0.;
    lineAt=max(lineAt,patch_*step(.35,front)*max(band(d-.86-.05*out_*out_,.012),band(d-1.24+.05*out_*out_,.012))*.6); // knee panel
    tone*=1.-(LEG(4.)?.3:.13)*patch_*step(LEG(4.)?.12:.35,front)*step((LEG(4.)?.5:.86)+.05*out_*out_,d)*step(d,(LEG(4.)?1.5:1.24)-.05*out_*out_);
    if(LEG(4.))lineAt=max(lineAt,step(.12,front)*max(band(d-.5-.05*out_*out_,.014),band(d-1.5+.05*out_*out_,.014))*.8);
    if(LEG(3.)){ float fade=exp(-pow((d-.75)*2.2,2.))*smoothstep(-.1,.8,front)+knee*.5*smoothstep(0.,.8,front);tone*=.8+fade*.55+.06*sin((p.x+p.y)*700.)*(1.-smoothstep(.4,1.2,fwidth(p.y)*700.))+(n3(p*60.)-.5)*.22;
      lineAt=max(lineAt,band(front+.1,.03)*step(.3,out_)*.7);float bk=box(vec2(out_*.9-.1,(d-.16)*4.),vec2(.45,.42),.1);lineAt=max(lineAt,step(front,-.2)*band(bk,.05)*.8); }
    if(LEG(6.)){ y+=curl(p)*.0025;tone*=.8+.3*curl(p); }
    lineAt=max(lineAt,band(d-1.99,.02)*.55);
  } else {
    float arm=sleeve(),d=vWear.x,mid=abs(p.x),f=step(0.,p.z);
    float soft=n3(vec3(p.x*30.,p.y*16.,p.z*30.)+4.),hang=1.-smoothstep(.06,.2,p.y);
    if(CUT(2.)){                                                                          // puffer: fat baffles with a tight stitch between
      float along=arm>.5?d*4.2:p.y*21.+n3(p*30.)*.12,k=abs(fract(along)-.5)*2.;y+=(1.-k*k*k)*.0125+(soft-.5)*.004;lineAt=max(lineAt,smoothstep(.86,1.,k)*.75);
    } else if(CUT(6.)){ float k=curl(p);y+=k*.0028+(soft-.5)*.008;tone*=.8+.3*k; }
    else if(CUT(3.)){ float rib=sin((arm>.5?vWear.x*110.:p.y*400.))*sin(atan(p.x,p.z)*80.)*(1.-smoothstep(.5,1.4,fwidth(p.y)*400.));tone*=1.+rib*.08;y+=rib*.0005+(soft-.5)*.009*FOLD; }
    else { float pull=n3(vec3(p.x*15.+p.y*20.*side,p.y*10.,p.z*20.)); y+=((soft-.5)*.013+pull*pull*.018)*FOLD; }
    y+=arm*smoothstep(1.5,1.8,d)*(.5+.5*sin(d*44.+soft*6.))*.0045*FOLD;                                   // sleeves bunch above the mitt
    y+=arm*exp(-pow((d-1.)*5.,2.))*(.5+.5*sin(d*60.+soft*8.))*.0035*FOLD;                                  // and at the elbow
    y+=(1.-arm)*hang*(.5+.5*sin(p.x*90.+soft*7.))*.0028*FOLD;
    float body_=1.-smoothstep(.1,.4,arm);
    if(CUT(0.)||CUT(2.)||CUT(6.)) lineAt=max(lineAt,body_*f*band(p.x,.006));                          // centre zip
    if(CUT(4.)){ // half zip, a big front pocket with a flap, and a yoke
      lineAt=max(lineAt,body_*f*band(p.x,.006)*step(.13,p.y));float pk=box(vec2(p.x,p.y-.045),vec2(.068,.042),.008),fl=box(vec2(p.x,p.y-.082),vec2(.072,.014),.004);
      y+=body_*f*((1.-smoothstep(-.004,.002,pk))*.004+(1.-smoothstep(-.003,.002,fl))*.003);lineAt=max(lineAt,body_*f*max(band(pk,.0035),band(fl,.0035)));lineAt=max(lineAt,body_*band(p.y-.178,.004)*.8); }
    if(CUT(5.)){ // button front and two chest pockets
      lineAt=max(lineAt,body_*f*max(band(abs(p.x)-.012,.0025)*.6,band(length(vec2(p.x,fract(p.y*22.)/22.-.022)),.005)));
      float pk=box(vec2(mid-.052,p.y-.155),vec2(.026,.03),.004);y+=body_*f*(1.-smoothstep(-.003,.002,pk))*.0035;lineAt=max(lineAt,body_*f*max(band(pk,.003),step(pk,0.)*band(p.y-.172,.003))); }
    if(CUT(6.)){ float pk=box(vec2(p.x-.052,p.y-.15),vec2(.03,.034),.004);y-=body_*f*(1.-smoothstep(-.003,.002,pk))*.001;lineAt=max(lineAt,body_*f*band(pk,.0035)); }
    if(CUT(0.)){ lineAt=max(lineAt,body_*f*band(mid-.052-(p.y-.15)*.12,.005)*step(.09,p.y)*step(p.y,.225)); // chest zips
      lineAt=max(lineAt,body_*(1.-f)*band(p.y-.225+mid*.25,.005)*.6);lineAt=max(lineAt,body_*f*band(mid-.07-(.02-p.y)*.35,.005)*step(-.045,p.y)*step(p.y,.03)); }
    if(CUT(1.)){ vec2 q=vec2(p.x,p.y+.018);float k=max(mid*.72+max(q.y,0.)*.75-.071,abs(q.y)-.047);y+=body_*f*(1.-smoothstep(-.004,.002,k))*.0045;lineAt=max(lineAt,body_*f*band(k,.004)*.8); // kangaroo pocket
      float cord=band(mid-.02-.012*sin(p.y*30.),.0045)*step(.165,p.y)*step(p.y,.27);y+=body_*f*cord*.004;tone*=1.+body_*f*cord*1.4; }
    if(CUT(1.)||CUT(3.)){ float rib=smoothstep(.0,.004,hem+.022-p.y)+arm*smoothstep(1.86,1.88,d);y+=rib*sin(atan(p.x,p.z+.001)*90.)*.0007;tone*=1.-.12*min(rib,1.); }
    else lineAt=max(lineAt,band(p.y-hem-.012,.004)*.5);
    float bb=bib();if(bb>0.){y+=bb*.004;lineAt=max(lineAt,step(.02,bb)*step(bb,.98)*.8);}
  }
  return y;
}
vec3 woodland(vec3 c){ // four tones, soft edged blobs
  vec3 p=vRest*vec3(17.,12.,17.);p+=n3(p*2.1)*.9;float a=n3(p),b=n3(p*1.25+7.3),d=n3(p*1.7+19.);
  vec3 o=c;o=mix(o,c*vec3(1.42,1.4,1.36),smoothstep(.56,.585,b));o=mix(o,c*vec3(.56,.58,.52),smoothstep(.55,.575,a));o=mix(o,c*vec3(.2,.21,.2),smoothstep(.66,.685,d));return o; }
/* Prints. p is the point on the body, tone comes later. */
vec3 plaid(vec3 c){ vec3 p=vRest;float u=sleeve()>.4?vWear.x*.16:p.y,v=sleeve()>.4?atan(p.z,.03)*.03:atan(p.x,p.z)*.085;vec2 g=abs(fract(vec2(u,v)/.05)-.5);
  float a=smoothstep(.27,.25,g.x),b=smoothstep(.27,.25,g.y);vec3 o=c*mix(1.,.36,a*.62)*mix(1.,.36,b*.62);float w=max(smoothstep(.035,.02,abs(g.x-.4)),smoothstep(.035,.02,abs(g.y-.4)));return mix(o,vec3(.86,.78,.6),w*.55); }
vec3 dye(vec3 a,vec3 b){ vec2 q=sleeve()>.4?vec2(vRest.z*1.4,(vWear.x-1.)*.13):vec2(vRest.x,vRest.y-.1);float r=length(q)+(n3(vRest*22.)-.5)*.03,t=atan(q.y,q.x)*.955+r*32.;float s=sin(t*2.)*.5+.5,w=n3(vRest*40.+3.);
  vec3 o=mix(a,b,smoothstep(.35,.65,s+(w-.5)*.35));o=mix(o,vec3(.97,.82,.24),smoothstep(.72,.9,sin(t*2.+1.7)*.5+.5));return mix(o,vec3(.96),smoothstep(.62,.8,w)*.55); }
float limb_(float t,float w){ // one bone: a shaft with two knuckles at each end
  float x=sleeve()>.4&&vCloth>0.?vRest.z*13.:vWear.y;x+=vCloth>0.?0.:0.;float k=max(smoothstep(.16,0.,t),smoothstep(.84,1.,t));return smoothstep(.04,-.04,abs(x)-(w+k*w*1.1)+k*.12*smoothstep(.12,0.,abs(x)))*step(.02,t)*step(t,.98); }
vec3 bones(vec3 c){ vec3 p=vRest;float m=abs(p.x),d=vWear.x,b=0.;
  if(vCloth<0.){ if(vWear.z>0.&&p.y<-.04){ if(d<1.)b=limb_((d-.14)/.8,.2);else { b=limb_((d-1.08)/.8,.26)*(1.-smoothstep(.05,.0,abs(vWear.y-.02)-.02)*step(1.2,d)*step(d,1.76)); } b=max(b,1.-smoothstep(.2,.24,length(vec2(vWear.y,(d-1.01)*4.))));} }
  else if(sleeve()>.4){ if(p.z>0.){ if(d<1.)b=limb_((d-.2)/.74,.16);else b=limb_((d-1.05)/.8,.17); } }
  else { float f=step(0.,p.z);
    float rib=abs(fract((p.y+m*mix(-.25,.35,f)*(1.+m*4.))*38.)-.5)*2.;b=smoothstep(.52,.6,1.-rib)*step(.085,p.y+m*.1)*step(p.y,.225)*step(m,.088-abs(p.y-.16)*.25)*step(.013,m);
    b=max(b,step(m,.0085)*mix(step(.42,fract(p.y*44.)+.18),1.,f*step(.11,p.y))*step(-.07,p.y)*step(p.y,.24)); // spine and breastbone
    float hip=abs(length(vec2(m-.034+p.y*.35,(p.y+.035)*1.3))-.026);b=max(b,f*smoothstep(.01,.007,hip)); }
  return mix(c,vec3(.9,.88,.8),clamp(b,0.,1.)); }
vec3 cow(vec3 c){ vec3 p=vRest*vec3(11.,9.,11.);p+=n3(p*1.7)*.8;return mix(c,vec3(.07,.06,.055),smoothstep(.53,.55,n3(p+2.))); }
// Two cloths meet in a seam: a clean edge at any distance, with a dark stitched groove along it. d is how far past the seam this point is.
float past(float d){ float e=min(fwidth(d),.02)*.75+1e-5;return smoothstep(-e,e,d); }
float seam(float d,float w){ float e=min(fwidth(d),.02);return 1.-.5*(1.-smoothstep(w,w+e+1e-5,abs(d)))*w/(w+e*.6); }
vec3 block(vec3 a,vec3 b){ vec3 p=vRest;float y=p.y+p.x*.35,w=sleeve()>.4?vWear.x:9.;vec3 gold=vec3(.95,.78,.2),o=mix(mix(a,gold,past(y-.138)),b,past(y-.162))*seam(y-.138,.0012)*seam(y-.162,.0012);if(w<3.)o=mix(mix(b,gold,past(w-.75)),a,past(w-1.35))*seam(w-.75,.009)*seam(w-1.35,.009);
  float z=abs(fract(p.x*9.)-.5)*.05+p.y;return mix(o,vec3(.1,.09,.16),step(abs(z-.045),.006)*step(w,9.)*step(8.,w)); }
vec3 crew(vec3 c){ vec3 p=vRest;float m=abs(p.x),b=sleeve()>.4?band(vWear.x-1.35,.12):max(band(p.y-.055,.02),band(m-.055,.016)*step(.055,p.y));float t=sleeve()>.4?band(vWear.x-1.35,.24):max(band(p.y-.055,.036),band(m-.055,.032)*step(.055,p.y));
  return mix(mix(c,vec3(.86,.92,.2),t),vec3(1.15,1.18,1.2),b); }
/* The four prints of the lodge shop: ridges at first light, northern lights, a snow leopard and cracked ice. */
vec2 round_(){ return sleeve()>.4?vec2(atan(vRest.z,.03)*.05+3.,.24-vWear.x*.13):vec2(atan(vRest.x,vRest.z)*.085,vRest.y); } // round the body, and up it
float ridge(float u,float n){ float a=abs(fract(u*n)-.5)*2.,b=abs(fract(u*n*2.7+.3)-.5)*2.;return a*.7+b*.3; }
vec3 peaks(vec3 a,vec3 b){ vec2 q=round_();float y=q.y,r1=.105+.05*ridge(q.x,7.),r2=.045+.05*ridge(q.x+.4,9.),r3=-.015+.045*ridge(q.x+.9,11.);
  vec3 o=mix(b,vec3(1.,.8,.5),smoothstep(.11,.17,y));o=mix(o,a*1.5+.1,smoothstep(.2,.29,y));vec3 far=mix(a,b,.45);
  o=mix(o,far,smoothstep(.002,-.002,y-r1));o=mix(o,vec3(.95,.93,.95),smoothstep(.002,-.002,y-r1)*smoothstep(-.016,-.012,y-r1-.006*sin(q.x*260.)));
  o=mix(o,mix(a,b,.18),smoothstep(.002,-.002,y-r2));return mix(o,a*.72,smoothstep(.002,-.002,y-r3)); }
vec3 aurora(vec3 a){ vec2 q=round_();float n=n3(vec3(q.x*18.,q.y*5.,1.)),m=n3(vec3(q.x*34.+4.,q.y*3.,9.)),y=q.y+.03*sin(q.x*30.+n*4.);
  float g=smoothstep(.02,.1,y)*smoothstep(.2,.1,y)*(.35+.9*m),v=smoothstep(.09,.17,y)*smoothstep(.27,.16,y)*(.3+.9*n);
  vec3 o=a+vec3(.05,.85,.5)*g+vec3(.55,.16,.75)*v;float s=h3(floor(vec3(q*230.,2.)));return mix(o,vec3(.95),step(.988,s)*(1.-g)); }
vec3 leopard(vec3 a,vec3 b){ vec2 q=round_()*vec2(27.,24.),i=floor(q);float o=0.,in_=0.;for(int k=0;k<9;k++){ vec2 c=i+vec2(float(k%3)-1.,float(k/3)-1.);float s=h3(vec3(c,3.)),t=h3(vec3(c,8.));vec2 d=q-c-.5-(vec2(s,t)-.5)*.5;float r=length(d*vec2(1.,1.15+.3*t)),w=atan(d.y,d.x);
    o=max(o,smoothstep(.13,.09,abs(r-.3))*smoothstep(-.75,-.45,sin(w*2.+s*6.)));in_=max(in_,smoothstep(.3,.24,r)); }return mix(mix(a,a*vec3(.8,.76,.7),in_),b,o); }
vec3 ice(vec3 a,vec3 b){ vec2 q=round_()*vec2(15.,13.);float d1=9.,d2=9.,id=0.;vec2 i=floor(q);for(int k=0;k<9;k++){ vec2 c=i+vec2(float(k%3)-1.,float(k/3)-1.);float s=h3(vec3(c,5.)),t=h3(vec3(c,11.));float d=length(q-c-vec2(s,t));if(d<d1){d2=d1;d1=d;id=s;}else d2=min(d2,d); }
  return mix(mix(a*.75,b,id*id*.9),vec3(.97),smoothstep(.07,.02,d2-d1)); }
/* A KIOSK print. The square on the back is .25 of a body height wide and the one in front .205, to fit between the sleeves, and the picture has its colour already multiplied by how solid it is. */
vec3 marked(vec3 c){ float f=step(0.,vRest.z);
#ifdef COAT
  if(f*bibbed>.5)return c; // an open jacket is worn over the bib
#endif
  float w=mix(.25,.205,f);vec2 q=vec2(vRest.x*(f*2.-1.)/w+.5,(vRest.y-mix(.02,.07,f))/w);
  vec4 m=texture2D(mark,vec2((clamp(q.x,.004,.996)+1.-f)*.5,q.y));if(sleeve()>.4||vCloth<0.||!gl_FrontFacing||q.x<0.||q.x>1.||q.y<0.||q.y>1.)return c;
  return mix(c,pow(m.rgb/max(m.a,.01),vec3(2.2)),m.a); }
vec3 topOf(){ vec3 c=jacket;float y=vRest.y;bool arm_=sleeve()>.5;float brk=-1.;if(CUT(2.))brk=DRAPED_&&arm_?.62-vWear.x:y-.2;if(CUT(4.)&&!PRINT(4.)&&!PRINT(9.))brk=DRAPED_?(arm_?.92-vWear.x:y-(vRest.z>0.?.192+abs(vRest.x)*.12:.215-abs(vRest.x)*.1)):y-.178;
  if(CUT(2.)||CUT(4.))c=mix(c,second,past(brk))*seam(brk,arm_&&DRAPED_?.009:.0012);
  if(CUT(5.))c=plaid(c);if(CUT(6.)&&!DRAPED_&&sleeve()<.4&&vRest.z>0.&&box(vec2(vRest.x-.052,y-.15),vec2(.03,.034),.004)<0.)c=mix(c*.42,second,.25);
  if(PRINT(1.))c=dye(jacket,second);if(PRINT(2.))c=bones(c);if(PRINT(3.))c=cow(c);if(PRINT(4.))c=block(jacket,second);if(PRINT(5.))c=crew(c);if(PRINT(6.))c=peaks(jacket,second);if(PRINT(7.))c=aurora(jacket);if(PRINT(8.))c=leopard(jacket,second);if(PRINT(9.))c=ice(jacket,second);if(PRINT(10.))c=woodland(c);
  c=marked(c);
  if(under.a>.5){ if(sleeve()>.4){ if(vWear.x>.62)c=second;if(vWear.x>.68){ if(under.a>1.5)discard;c=under.rgb; } }else if(y>HOODED){ if(under.a>1.5)discard;c=under.rgb; } } // a tee: the sleeves and hood it was cut with are left off, and the arms and neck under it are real (or, before the body has loaded, a hoodie's)
  return mix(c,pants,smoothstep(.4,.6,bib())); }
vec3 lowOf(){ vec3 c=pants;if(LEG(1.))c=woodland(c);if(LEG(2.)){float s=step(.3,vWear.y),q=abs(vWear.z);c=mix(c,vec3(.94),s*max(smoothstep(.05,.03,abs(q-.13)),smoothstep(.05,.03,abs(q-.36))));}
  if(PRINT(2.))c=bones(c);return c; }`;
// Photographed clothes: the front on the front and the back on the back, sleeves in the second colour, collar and hood in the first.
const SHOT = `
uniform sampler2D shotA,shotB;varying vec2 vShot;
vec3 shotOf(vec3 c){ vec3 f=texture2D(shotA,vShot).rgb;
#if SHOT == 1
  vec3 b=texture2D(shotB,vec2(1.-vShot.x,vShot.y)).rgb;f=mix(b,f,smoothstep(-.12,.12,vOut.z));
  f=mix(f,second,smoothstep(.35,.6,sleeve()));f=mix(f,jacket,smoothstep(1.,1.04,vShot.y)*(1.-step(.4,sleeve())));return mix(f,pants,smoothstep(.4,.6,bib()));
#else
  return f;
#endif
}`;
// What each top and pair of pants is woven from: patches in stuff.js.
const WOVEN = { hoodie: 'jersey', shell: 'ripstop', anorak: 'nylon', puffer: 'nylon', flannel: 'wool', sherpa: 'sherpa', knit: 'knit' }, WOVEN_LEG = { denim: 'denim', stripe: 'jersey', work: 'canvas', camo: 'canvas', cargo: 'ripstop', bibs: 'canvas', sherpa: 'sherpa' };
const wovenTop = look => look.under && look.cut === 'knit' ? 'jersey' : WOVEN[look.cut] || 'nylon'; // a tee is a knit with bare arms
// The fabric's name in flow.js, which knows how it moves. Padding moves like padding whatever the outside is woven from.
export const clothOf = (look, low) => low ? WOVEN_LEG[look.legs] || 'nylon' : ['puffer', 'vest'].includes(look.cut) ? 'padded' : wovenTop(look);
// The print on the chest and back of each piece, so a contest bib can go on and off without making the rider again.
export const MARKS = new WeakMap();
export function clothe(look, skin, region, air, within, cling, fall, tuck, draped, feel) {
  const bare = region === 'neck', m = draped ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: ['puffer','vest'].includes(look.cut) ? .65 : look.cut === 'shell' || look.cut === 'anorak' ? .72 : .95, metalness: 0, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ color: bare ? skin : '#ffffff', vertexColors: true, specular: '#10141c', shininess: look.cut === 'puffer' || look.cut === 'anorak' ? 26 : 8 });
  if (bare) return m;
  const u = { jacket: { value: new THREE.Color(look.jacket) }, pants: { value: new THREE.Color(look.pants) }, second: { value: new THREE.Color(look.second || look.jacket) }, cut: { value: CUTS[look.cut] || 0 }, legs: { value: LEGS[look.legs] || 0 }, print: { value: PRINTS[look.print] || 0 }, mark: { value: printOf(look.mark, look.flag) }, bibbed: { value: 0 }, under: { value: look.under && !draped?.tee ? new THREE.Vector4(...new THREE.Color(look.under).toArray(), look.fleshed ? 2 : 1) : new THREE.Vector4(0, 0, 0, 0) }, tall: { value: look.H }, neck: { value: look.neck || 0 }, hem: { value: draped?.hem ?? fitOf(look.cut, look.legs).hem }, air, within, cling, fall, tuck, ...feel };
  if (draped?.kind === 'top' && ['vest', 'workvest'].includes(look.cut)) m.defines = { ...m.defines, SLEEVELESS: 1 };
  MARKS.set(m, u);
  if (draped) { u.sewn = { value: draped.picture }; u.fold = draped.fold; u.over = { value: draped.over }; if (draped.rest) { u.limb = draped.rest.limb; u.press = draped.rest.press; u.first = { value: draped.rest.first }; m.defines = { ...m.defines, LIMBS: draped.rest.n }; } m.defines = { ...m.defines, DRAPED: draped.kind === 'top' ? '1.' : '-1.', FOLD: '.2' }; if (draped.sheet) { u.sheet = draped.sheet; u.lining = { value: new THREE.Color(draped.lining) }; m.defines.COAT = 1; } if (draped.under) m.defines.UNDER = draped.under; if (draped.layered) m.defines.LAYERED = 1; } else m.defines = { ...m.defines, FOLD: '1.' };
  // A photo of real clothes takes the place of the plain colour, under the weave and the stitching.
  const own = look.scan || {}, shot = draped && (draped.kind === 'low' ? print(own.low) : print(own.top) || print(own.back && own.back + '-back')); if (shot) { lay(draped.geo, draped.kind); m.defines.SHOT = draped.kind === 'top' ? '1' : '2'; Object.assign(u, { shotA: { value: shot }, shotB: { value: print(own.back) || print(own.top + '-back') || shot } }); }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    const woven = STUFF[draped?.kind === 'low' ? WOVEN_LEG[look.legs] || 'nylon' : wovenTop(look)]; if (draped) { s.uniforms.patches = { value: patches() }; s.uniforms.woven = { value: new THREE.Vector4(woven[0], woven[1], woven[2] * .8, woven[3]) }; }
    if (draped) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 dpos,cut;attribute vec4 dnor;attribute vec2 open;uniform float fold[5],over;varying float vOpen;varying vec2 vSewn;varying vec3 vOut;
#ifdef SHOT
attribute vec2 shot;varying vec2 vShot;
#endif
float folded(){ float k=0.;for(int i=0;i<4;i++){ float b=skinIndex[i];k+=skinWeight[i]*(b<1.5||b>9.5?fold[4]:mod(b,2.)<.5?(b<5.5?fold[0]:fold[2]):(b<5.5?fold[1]:fold[3])); }return k; }
#ifdef COAT
${SHEET}
#endif
${REST}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,dnor.xyz,clamp(folded(),0.,1.)));');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (draped ? '' : 'attribute float cloth;\n') + '#define COLLAR .335\n#define CLEAR .13\n#define DRAPED_ ' + !!draped + '\nattribute vec3 wear;uniform vec4 air;uniform vec3 cling[19],fall,gust,feel[2];uniform vec2 buried;uniform float wring;uniform float tall,hem,tuck,within,neck;varying float vCloth;varying vec3 vWear,vRest;' + `
// The loose edges are rings of points that each move on their own (flow.js): 8 round the hem from the front, 4 round each pant leg, one a sleeve.
vec3 ring(int from,int n,float turn){ float k=fract(turn/6.2831853+1.)*float(n);int i=int(k);return mix(cling[from+i%n],cling[from+(i+1)%n],smoothstep(0.,1.,fract(k))); }`).replace('#include <begin_vertex>', draped ? `float fold_=folded();vec3 transformed=position+dpos*fold_;float cloth=DRAPED;vSewn=uv;vOut=normal;vCloth=cloth;vWear=wear;vRest=cut;vOpen=mix(open.x,open.y,clamp(fold_,0.,1.));
#ifdef SHOT
vShot=shot;
#endif
#ifdef UNDER
float bag_=UNDER<1.5?smoothstep(.07,.1,-cut.z)*smoothstep(.17,.23,cut.y):0.;transformed=mix(position+dpos*fold_*.35,transformed,bag_);transformed.xz*=1.-mix(.08,.15,smoothstep(.12,.0,cut.y))*(1.-bag_);transformed.z-=tall*.02*bag_; // worn under a jacket, it lies closer to the body, but a hood that is down lies outside
#endif
if(cloth<0.){ vec3 n0=objectNormal;transformed-=n0*tall*.013*smoothstep(over-.012,over+.02,cut.y);            // the pants sit in under the jacket, never through it
  n0.y=0.;transformed+=n0*tall*.012*smoothstep(1.55,1.95,wear.x); }                                            // and the cuffs open out over the boots` : `#include <begin_vertex>
vCloth=cloth;vWear=wear;vRest=position/tall;
float up_=vRest.y>.0?0.:tuck*(1.-(cloth<0.?0.:wear.z))*smoothstep(.0,hem,vRest.y)*(1.-smoothstep(hem-.005,hem-.06,vRest.y)); // folded in half, the jacket rides up and bunches
transformed.y=mix(transformed.y,max(vRest.y,(-.05+.4*vRest.y))*tall,up_);if(position.z<0.)transformed.z*=1.-.6*up_*(1.-smoothstep(.05,.1,abs(vRest.x)));`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
#ifdef COAT
float coat_=net.z;if(coat_>0.){ vec3 p_;mat3 t_=carried(p_);transformed=mix(transformed,p_,coat_);objectNormal=normalize(mix(objectNormal,t_*normal,coat_)+1e-5);vNormal=normalize(normalMatrix*objectNormal); }
#else
const float coat_=0.;
#endif
{ // Loose cloth hangs from the body, swings with its own weight, and ripples in the wind.
  bool low=cloth<0.;int side=position.x>0.?0:1;float d=wear.x,sleeve_=low?0.:wear.z*step(.01,vRest.y);
  float leg_=low?smoothstep(.3,1.5,d):0.,cuff_=sleeve_*smoothstep(.25,1.1,d)*(1.-.75*smoothstep(1.6,2.,d)),skirt=low?1.-smoothstep(0.,.05,hem-vRest.y):(1.-sleeve_)*smoothstep(.1,hem,vRest.y);
  vec3 n_=normalize(objectNormal+1e-5);float under=max(0.,dot(n_,fall));
  float round_=atan(vRest.x,vRest.z);if(DRAPED_){ leg_*=.62;skirt*=.8;cuff_*=.6; }
  vec3 cloth_=low?feel[1]:feel[0];
  if(leg_>0.)transformed+=ring(side==0?8:12,4,atan(wear.y,wear.z))*leg_*(1.-.2*smoothstep(1.8,2.05,d));
  skirt*=1.-coat_;cuff_*=1.-coat_;
  transformed+=cling[16+side]*cuff_;if(skirt>0.)transformed+=ring(0,8,round_)*skirt;${draped ? '\n  if(!low)transformed+=cling[18]*smoothstep(.076,.112,-cut.z)*smoothstep(.17,.23,cut.y);' : ''}
  transformed+=fall*tall*under*(low?.017*smoothstep(.15,.6,d)*(1.-smoothstep(1.5,1.9,d)):.012*cuff_+.004*skirt);   // slack hangs under a bent knee or arm
  // The wind presses the side it meets and fills the side it leaves, where folds run down the cloth in the direction of the air.
  float blow_=length(gust);vec3 way=blow_>.01?gust/blow_:vec3(0.,0.,-1.);float power=min(1.,blow_*blow_/230.),lee=smoothstep(-.3,.6,dot(n_,way));
  float back_=low?0.:(1.-sleeve_)*smoothstep(-.02,.06,vRest.y)*(1.-smoothstep(.2,.29,vRest.y))*cloth_.z*(1.-coat_),loose=max(max(leg_,cuff_*.6),skirt),free_=max(loose,back_*.55);
  float snow_=low?smoothstep(1.9-(side==0?buried.x:buried.y),2.05-(side==0?buried.x:buried.y),d):0.;free_*=1.-snow_;                    // no wind under the snow
  transformed+=n_*tall*power*(lee*back_*.022-(1.-lee)*(low?leg_*.004:0.));
  vec3 run_=way+lee*(cross(vec3(0.,1.,0.),way)*.7+vec3(0.,-.45,0.));                                                  // behind the body the air tumbles, and so do the folds
  float t=air.w*26.,at_=dot(transformed,run_)/tall,own=vRest.y*17.+vRest.x*11.+float(side)*2.,k1=52.*cloth_.y,k2=93.*cloth_.y,p1=at_*k1-t+sin(own)*1.3,p2=at_*k2-t*1.62+sin(own*1.7+1.)*1.5;
  float swell=.6+.4*sin(t*.13+own*.4),high=free_*cloth_.x*swell*mix(.25,1.,lee)*(.0018+.023*power);
  transformed+=n_*tall*high*(sin(p1)*.65+sin(p2)*.35);vec3 slope=run_*high*(cos(p1)*.65*k1+cos(p2)*.35*k2);
  if(!low){ // shoulders turned against the hips wring the jacket: folds climb across the waist the way it is twisted
    float tight=min(1.,abs(wring)*1.1)*(1.-sleeve_)*smoothstep(hem,hem+.07,vRest.y)*(1.-coat_)*(1.-smoothstep(.14,.24,vRest.y))*(feel[0].y*.7+.3),rows=5.,rise=34.*sign(wring),p3=round_*rows+vRest.y*rise,fold3=.5+.5*sin(p3);
    transformed+=n_*tall*.0055*tight*(fold3*fold3-.45);vec3 round3=normalize(cross(vec3(0.,1.,0.),n_)+vec3(1e-4,0.,0.));slope+=(round3*rows/.12+vec3(0.,rise,0.))*.0055*tight*fold3*cos(p3); }
  slope-=n_*dot(slope,n_);vNormal=normalize(vNormal-normalMatrix*slope*(DRAPED_?1.:.5));                                                 // so the folds catch the light
  transformed+=n_*loose*tall*(1.-snow_)*.016*max(0.,air.z);transformed.y+=air.z*(DRAPED_?leg_*.028:loose*.028+skirt*.03*tall); }                             // fills with air on the way down
#ifdef LIMBS
vNormal=normalize(vNormal+normalMatrix*rest(transformed,coat_));
#endif
// Seen from inside the helmet the body is all there: shoulders, arms and back, so you look over them and never through them.
// The collar and hood lie flat around the neck, since the head that filled them is not drawn. Whatever comes right up to the eyes
// is moved out along the line of sight. That keeps its place in the picture and never cuts it open.
if(within>0.){ float lid_=smoothstep(COLLAR,COLLAR+.014,vRest.y)*(1.-step(.5,wear.z));
  mat4 chest_=bindMatrixInverse*getBoneMatrix(1.)*bindMatrix;
  vec3 worn_=(inverse(chest_)*vec4(transformed,1.)).xyz;worn_.y=min(worn_.y,(COLLAR+neck+.004-.03*smoothstep(.075,.05,length(worn_.xz)/tall))*tall);
  transformed=mix(transformed,(chest_*vec4(worn_,1.)).xyz,lid_);
  vNormal=normalize(mix(vNormal,normalize(normalMatrix*mat3(chest_)*vec3(0.,1.,0.)),lid_));
  vec3 eye_=(modelViewMatrix*vec4(transformed,1.)).xyz;float near_=length(eye_);
  if(near_<2.*CLEAR)transformed+=(inverse(modelViewMatrix)*vec4(eye_*((CLEAR+near_*.5)/max(near_,1e-4)-1.),0.)).xyz; }`).replace('#include <project_vertex>', `#include <project_vertex>
#ifdef LIMBS
// Under the hem of the top, pants count as a little further away than they are, the same as the body does, so the cloth over them always hides them.
float deep_=DRAPED<0.?smoothstep(-.03,.03,cut.y-over)*.03:0.;
#ifdef LAYERED
deep_=.075*smoothstep(-.07,0.,cut.y-over); // two layers over the lap: pants, then what is worn underneath, then the jacket
#endif
#ifdef UNDER
deep_=.05-.075*bag_;
#endif
if(deep_!=0.&&within<.5){ vec4 far_=projectionMatrix*vec4(mvPosition.xyz*(1.+deep_*tall/length(mvPosition.xyz)),1.);gl_Position.z=far_.z/far_.w*gl_Position.w; }
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (draped ? 'varying float vOpen;varying vec2 vSewn;varying vec3 vOut;uniform sampler2D sewn;uniform vec4 woven;uniform vec3 lining;vec4 sewn_,laid,worn_;vec2 ux_,uy_,wx_,wy_;\n' : '') + '#define DRAPED_ ' + !!draped + '\n' + CLOTH + (shot ? SHOT : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef UNDER
if(UNDER>.5&&(vWear.z>.3||(UNDER>1.5&&vRest.y>.2&&vRest.z<.035)))discard; // the jacket's own sleeves cover these
#endif
${draped ? 'sewn_=texture2D(sewn,vSewn);float ink_=sewn_.a*2.-1.;lineAt=clamp(-ink_*1.15,0.,1.);tone=LEG(4.)&&vCloth<0.?.9:1.;' : 'float lift=drape();'}float edge=fwidth(vCloth)*.75+.0001;float over_=smoothstep(-edge,edge,vCloth);
diffuseColor.rgb*=mix(over_<1.?lowOf():vec3(0.),over_>0.?topOf():vec3(0.),over_)${shot ? draped.kind === 'low' ? ';diffuseColor.rgb=shotOf(diffuseColor.rgb)' : ';diffuseColor.rgb=marked(shotOf(diffuseColor.rgb))' : ''};
diffuseColor.rgb*=tone*mix(1.,.42,clamp(lineAt,0.,1.));
` + (draped ? `laid=lay(woven.x,woven.y,vRest*tall,vOut,ux_,uy_);worn_=lay(12.,.5,vRest*tall,vOut,wx_,wy_);diffuseColor.rgb*=laid.b*worn_.b*1.55;` : 'diffuseColor.rgb*=.93+.14*n3(vRest*420.);') + (draped ? `
// Worn cloth is never one flat colour: it fades in patches, and the pant cuffs and the seat pick up melt and dirt.
diffuseColor.rgb*=.9+.2*n3(vRest*13.);if(vCloth<0.){ float low_=smoothstep(1.45,2.05,vWear.x+.25*n3(vRest*40.));diffuseColor.rgb*=1.-.3*low_; }
float trim_=smoothstep(.12,.3,ink_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.047,.052),trim_);
diffuseColor.rgb*=mix(.55,1.,smoothstep(.0,.9,vOpen))*mix(.36,1.,smoothstep(.1,.95,sewn_.b))*(gl_FrontFacing?1.:mix(.4,.92,smoothstep(.17,.225,vRest.y)*(1.-smoothstep(.235,.26,vRest.y)))); // little light gets inside a top, so from the hem up to the chest it is dark, as at the neck and cuffs; at an armhole, where a tight fold can turn it outward, it passes for the outside
#ifdef COAT
if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,lining*(.36+.11*n3(vRest*60.))*mix(.75,1.,laid.b),smoothstep(.34,.1,vWear.z)); // the lining, which is only seen on the body: next to a sleeve a fold shows the outside
#endif
diffuseColor.rgb*=1.+.35*pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition))*(gl_FrontFacing?1.:-1.),0.,1.),3.); // the soft edge light of cloth` : ''))
      .replace('#include <normal_fragment_maps>', draped ? `#include <normal_fragment_maps>
{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),a_=cross(py,normal),b_=cross(normal,px);vec2 ux=dFdx(vSewn),uy=dFdy(vSewn);vec3 S=a_*ux.x+b_*uy.x,T=a_*ux.y+b_*uy.y;float d_=max(dot(S,S),dot(T,T));
  vec2 n_=(sewn_.rg*255.-128.)/127.;vec3 m_=vec3(n_,sqrt(max(.04,1.-dot(n_,n_))));if(!gl_FrontFacing)m_.xy=-m_.xy;normal=d_==0.?normal:normalize((S*m_.x+T*m_.y)*inversesqrt(d_)+normal*m_.z);
  vec3 v_=normalize(vViewPosition);float nv_=dot(normal,v_);normal=normalize(normal+v_*max(0.,.12-nv_));float in_=gl_FrontFacing?1.:-1.;normal=press(normal,(worn_.rg*255.-128.)/127.*1.15*in_,wx_,wy_);normal=press(normal,(laid.rg*255.-128.)/127.*woven.z*in_,ux_,uy_); }` : `#include <normal_fragment_maps>
{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
  vec2 dh=vec2(dFdx(lift),dFdy(lift))*tall*step(fwidth(vCloth),.5);vec3 grad=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-clamp(grad,-2.2*abs(det),2.2*abs(det))); }`);
    if (draped) { s.fragmentShader = s.fragmentShader.replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(woven.w+(.5-laid.a)*.2,.1,1.);'); shine(s); } };
  // The cloth has an inside too. A fold seen from behind is dark lining, not a hole.
  m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide;
  m.customProgramCacheKey = () => draped ? 'draped' + draped.kind + (draped.sheet ? 'open' : '') + (draped.under ? 'under' + draped.under : '') + (draped.layered ? 'layered' : '') + (shot ? 'shot' : '') : 'suit';
  return m;
}
