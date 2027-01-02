/* The rider's body under the clothes: neck, trunk, arms and legs, always in a plain base layer. Made by tools/body/human.mjs from a real human figure, on the same
   bones the clothes are cut on; shape.js then moves both onto the rider's own skeleton and shape, so the clothes keep sitting on it.
   Sizes are in body heights until a rider's height is put in. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { piece } from './tailor.js';
import { STUFF, LAY, patches, shine, hollows } from './stuff.js';
import { COUNT, fieldAt } from './muscles.js';
import { CUT } from './shape.js';
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, SPLAY = .2, ARM = .85;
/* The figure this was made from had a head, and what is left of its chin stuck out of the throat as a round lump whenever the head turned. The throat is brought back to a
   neck's own depth, and the higher up it is the more it goes with the head, so the two never come apart. */
const tuck = (y, x, z) => { const most = mix(.05, .029, ease(.298, .316, y)); return y > .298 && z > most - .006 ? most - .006 + .006 * (1 - Math.exp(-(z - most + .006) / .006)) : z; };
const nape = (y, x, z) => { const b = ease(.2, 1, Math.abs(Math.atan2(x, z - .004)) / Math.PI); return ease(.296 + .0176 * b, .3232 + .0208 * b, y); }; // the collar stays with the shoulders. The same as in face.js, which measures from the middle of the head
export const SLEEVE = .62; // where a T-shirt ends: this far down the upper arm

/* The body at the size the clothes are cut to: H is the height, g the build. `worn` says what is on over it: { top, sleeve: how far down the arm it goes }.
   Wherever something is worn the body draws in a little, so it never shows through a fold. A bare forearm, neck or wrist keeps its true size. */
const SHARP = 1.6, creases = {}, welds = {}, fields = {}; // the shade in the body's folds, worked out once
let fine = null;
/* The figure comes with about five thousand points, too few for a muscle to show as more than a soft swell. Every triangle is cut into four, and each new
   point is set on the curve its two neighbours' skin describes, so limbs stay round. Crowds keep the coarse figure. */
function finer(a) {
  const P = a.position[0], N = a.normal[0], F = a.wear[0], B = a.bone[0], S = a.share[0], I = a.index[0], n = P.length / 3, mids = new Map(), p = Array.from(P), nn = Array.from(N), f = Array.from(F), b = Array.from(B), sh = Array.from(S), idx = [];
  const part = v => v < -3000 ? 0 : v > 17400 ? 2 : 1, mid = (i, j) => { if (i > j) [i, j] = [j, i]; const key = i * n + j, had = mids.get(key); if (had !== undefined) return had; const m = p.length / 3;
    const d = [0, 1, 2].map(c => P[j * 3 + c] - P[i * 3 + c]), ni = [0, 1, 2].map(c => N[i * 4 + c] / 127), nj = [0, 1, 2].map(c => N[j * 4 + c] / 127), di = d[0] * ni[0] + d[1] * ni[1] + d[2] * ni[2], dj = d[0] * nj[0] + d[1] * nj[1] + d[2] * nj[2];
    for (let c = 0; c < 3; c++) p.push((P[i * 3 + c] + P[j * 3 + c]) / 2 + (di * ni[c] - dj * nj[c]) / 8); const l = Math.hypot(ni[0] + nj[0], ni[1] + nj[1], ni[2] + nj[2]) || 1; for (let c = 0; c < 3; c++) nn.push((ni[c] + nj[c]) / l * 127); nn.push(0);
    const same = part(F[i * 2]) === part(F[j * 2]), from = F[i * 2] <= F[j * 2] ? i : j; f.push(same ? (F[i * 2] + F[j * 2]) / 2 : F[from * 2], same ? (F[i * 2 + 1] + F[j * 2 + 1]) / 2 : F[from * 2 + 1]);
    const by = new Map(); for (const v of [i, j]) for (let c = 0; c < 4; c++) if (S[v * 4 + c]) by.set(B[v * 4 + c], (by.get(B[v * 4 + c]) || 0) + S[v * 4 + c]); const top = [...by].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((t, e) => t + e[1], 0); let left = 255;
    for (let c = 0; c < 4; c++) { const e = top[c], v = e ? c === top.length - 1 ? left : Math.min(left, Math.round(e[1] / sum * 255)) : 0; left -= v; b.push(e ? e[0] : 0); sh.push(v); }
    mids.set(key, m); return m; };
  for (let t = 0; t < I.length; t += 3) { const x = I[t], y = I[t + 1], z = I[t + 2], xy = mid(x, y), yz = mid(y, z), zx = mid(z, x); idx.push(x, xy, zx, xy, y, yz, zx, yz, z, xy, yz, zx); }
  return { position: [Float32Array.from(p)], normal: [Float32Array.from(nn)], wear: [Float32Array.from(f)], bone: [Uint8Array.from(b)], share: [Uint8Array.from(sh)], index: [Uint16Array.from(idx)] };
}
export function cutBody(H, g, worn = {}, lite) {
  const { a: coarse, scale } = piece('body'), a = lite ? coarse : fine ||= finer(coarse), k = lite && a.lite_position ? 'lite_' : lite ? 'lite' : '', P = a.position[0], N = a.normal[0], F = a.wear[0], n = P.length / 3, w = Math.sqrt(g), fat = mix(1, w, .7), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), wear = new Float32Array(n * 3);
  const B = a.bone[0], S = a.share[0], I = a.index[0], sl = Math.sin(SPLAY), cl = Math.cos(SPLAY), sa = Math.sin(ARM), ca = Math.cos(ARM);
  // Which muscles lie under each point never changes, so it is worked out once for the figure.
  const field = fields[k] ||= (() => { const pull = new Float32Array(n * 4), swell = new Float32Array(n * 4), lift = new Float32Array(n), found = [];
    for (let i = 0; i < n; i++) { const side = P[i * 3] < 0 ? -1 : 1, under = fieldAt(P[i * 3] * scale * side, P[i * 3 + 1] * scale, P[i * 3 + 2] * scale, N[i * 4] / 127 * side, N[i * 4 + 1] / 127, N[i * 4 + 2] / 127, found);
      for (let j = 0; j < 4; j++) { const f = under[j]; pull[i * 4 + j] = f ? f[0] + (side < 0 ? COUNT : 0) : 0; swell[i * 4 + j] = f ? f[1] : 0; if (f) lift[i] += f[1] * (j ? .15 : .42); } }
    // Sharpened: what stands above its surroundings is lifted more and the grooves between muscles are cut deeper.
    { const at = new Map(), one = new Uint32Array(n); for (let i = 0; i < n; i++) { const key = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2], j = at.get(key); if (j === undefined) { at.set(key, i); one[i] = i; } else one[i] = j; }
      let soft = Float32Array.from(lift), sum = new Float32Array(n), cnt = new Float32Array(n);
      for (let pass = 0; pass < 5; pass++) { sum.fill(0); cnt.fill(0); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const u = one[I[t + e]], v = one[I[t + (e + 1) % 3]]; sum[u] += soft[v]; cnt[u]++; sum[v] += soft[u]; cnt[v]++; }
        for (let i = 0; i < n; i++) if (one[i] === i && cnt[i]) sum[i] = (soft[i] + sum[i] / cnt[i]) / 2; for (let i = 0; i < n; i++) soft[i] = cnt[one[i]] ? sum[one[i]] : soft[i]; }
      for (let i = 0; i < n; i++) lift[i] = Math.max(-.004, lift[i] * 1.15 + (lift[one[i]] - soft[i]) * SHARP); }
    return { pull, swell, lift }; })();
  for (let i = 0; i < n; i++) {
    let x = P[i * 3] * scale; const y = P[i * 3 + 1] * scale, z = P[i * 3 + 2] * scale, side = x < 0 ? -1 : 1; x *= side; wear[i * 3] = F[i * 2] / 6000; wear[i * 3 + 1] = F[i * 2 + 1] / 60000 + (worn.sleeve < 1 && wear[i * 3] > -.5 && wear[i * 3] < 1 ? .06 : 0); // under a tee the base layer's own sleeve stops short of its hem
   
    let arm = 0, leg = 0; for (let j = i * 4; j < i * 4 + 4; j++) { const b = B[j]; if (b > 1 && b < 6) leg += S[j] / 255; else if (b > 5 && b < 10) arm += S[j] / 255; }
    // A broader build has thicker arms and legs, but the same wrists. Every part shares the change with its neighbours by how much it follows each bone.
    const down = ((x - .112) * sa - (y - CUT.sho) * ca) / CUT.up, far = down > 1 ? 1 + (down - 1) * CUT.up / CUT.fore : down, thick = (fat - 1) * ease(.05, .35, far) * (1 - ease(1.6, 1.95, far)) + .17 * ease(.9, 1.12, far) * (1 - ease(1.22, 1.55, far)), out = (x - .112) * ca + (y - CUT.sho) * sa;
    // Muscle. Round the arm: 0 is its outer side, a quarter turn is the front. Each muscle lifts the skin where it lies: the cap of the shoulder, biceps in front and
    // triceps behind, the two bellies of the forearm below the elbow, the point of the elbow, and a wrist that is wider than it is deep.
    const round = Math.atan2(z + .004, out), lobe = (at, a, b, c, d) => Math.max(0, Math.cos(round - at)) ** 2 * ease(a, b, far) * (1 - ease(c, d, far));
    const flex = 0; // the arm's muscles come from muscles.js now
    const flat = arm * ease(1.7, 1.95, far) * .1;
    const low = (x * sl - y * cl) / CUT.thigh, shinned = low > 1 ? 1 + (low - 1) * CUT.thigh / CUT.shin : low, wide = (fat - 1) * ease(.05, .4, low), across = (x - .052) * cl + y * sl, trunk = 1 - arm - leg;
    // Measured people (US Army survey 2012, men and women together) are wider at the waist and deeper through the chest and seat than the figure was: a waist of 16.5 parts in a hundred of body height, not 14.5.
    const waist = 1 + .13 * ease(.0, .07, y) * (1 - ease(.11, .19, y)), deep = 1 + (z > 0 ? .07 * ease(.13, .19, y) * (1 - ease(.25, .29, y)) : .08 * ease(-.12, -.05, y) * (1 - ease(.0, .06, y)));
    const around = Math.atan2(z, across), bulge = (at, a, b, c, d, p = 2) => Math.max(0, Math.cos(around - at)) ** p * ease(a, b, shinned) * (1 - ease(c, d, shinned)), tone = 0;
    const X = trunk * x * waist * mix(w, 1, ease(.27, .31, y)) + arm * (x + out * (thick + flex + flat) * ca) + leg * (x + across * (wide + tone) * cl), Y = y + arm * out * (thick + flex + flat) * sa + leg * across * (wide + tone) * sl, Z = tuck(y, x, z) * (trunk * w * deep + arm * (1 + thick + flex - flat) + leg * deep * (mix(w, fat, ease(.05, .4, low)) + tone));
    const nx = N[i * 4] / 127, ny = N[i * 4 + 1] / 127, nz = N[i * 4 + 2] / 127, tight = worn.top ? trunk * (worn.open ? .017 * (1 - ease(.12, .17, y) * ease(.0, .03, z)) : .017) * (1 - ease(.27, .3, y) * ease(.07, .045, x)) + leg * .007 + arm * mix(.013, .005, ease(.2, .6, far)) * (1 - ease(worn.sleeve - .3, worn.sleeve - .1, far)) : 0;
    // The trunk's own muscle, as far out or in along the skin as each lies: chest and the fold under it, breastbone, the two columns of the stomach and the line between
    // them, collar bones; behind, shoulder blades, the furrow of the spine and the long muscles beside it, the slope from neck to shoulder, the seat and the fold under it.
    // Every muscle that lies under this point lifts the skin by a part of its thickness, and is remembered so the skin can follow it as it swells.
    const relief = field.lift[i];
    if (worn.top) wear[i * 3 + 2] = Math.min(1, trunk * (1 - ease(.27, .3, y) * ease(.07, .045, x)) + leg * (1 - ease(1.75, 1.9, low > 1 ? 1 + (low - 1) * CUT.thigh / CUT.shin : low)) + arm * (1 - ease(worn.sleeve - .25, worn.sleeve - .1, far)) * (1 - ease(1.7, 1.9, far)));
    const slim = F[i * 2] < -3000 ? 1 - .25 * ease(.001, .012, F[i * 2 + 1] / 60000) : 1; // the face brings the skin of the neck down to the collar: what is above the collar here stays inside it
    pos[i * 3] = (X * side * slim - nx * (tight - relief)) * H; pos[i * 3 + 1] = (Y - ny * (tight - relief)) * H; pos[i * 3 + 2] = (.005 + (Z - .005) * slim - nz * (tight - relief)) * H; nor[i * 3] = nx; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = nz;
  }
  // The light has to see the new shape too: every point faces the way its own triangles do, and points that lie on a seam of the figure share one direction.
  { const one = welds[k] ||= (() => { const at = new Map(), one = new Uint32Array(n); for (let i = 0; i < n; i++) { const key = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2], j = at.get(key); if (j === undefined) { at.set(key, i); one[i] = i; } else one[i] = j; } return one; })(), acc = new Float32Array(n * 3);
    for (let t = 0; t < I.length; t += 3) { const p = I[t] * 3, q = I[t + 1] * 3, r = I[t + 2] * 3, ux = pos[q] - pos[p], uy = pos[q + 1] - pos[p + 1], uz = pos[q + 2] - pos[p + 2], vx = pos[r] - pos[p], vy = pos[r + 1] - pos[p + 1], vz = pos[r + 2] - pos[p + 2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      for (const v of [I[t], I[t + 1], I[t + 2]]) { const o = one[v] * 3; acc[o] += cx; acc[o + 1] += cy; acc[o + 2] += cz; } }
    for (let i = 0; i < n; i++) { const o = one[i] * 3, l = Math.hypot(acc[o], acc[o + 1], acc[o + 2]); if (l > 1e-12 && acc[o] * nor[i * 3] + acc[o + 1] * nor[i * 3 + 1] + acc[o + 2] * nor[i * 3 + 2] > 0) { nor[i * 3] = acc[o] / l; nor[i * 3 + 1] = acc[o + 1] / l; nor[i * 3 + 2] = acc[o + 2] / l; } } }
  const geo = new THREE.BufferGeometry(), set = (k, arr, m, norm) => geo.setAttribute(k, new THREE.BufferAttribute(arr, m, norm)); set('position', pos, 3); set('normal', nor, 3); set('wear', wear, 3); set('pull', field.pull, 4); set('swell', field.swell, 4); set('cave', creases[k + Math.round(g * 12) + (worn.top ? 't' : '')] ||= hollows(Float32Array.from(pos, v => v / H), I), 2);
  const bone = Uint8Array.from(B), share = Uint8Array.from(S); for (let i = 0; i < n; i++) { // the neck turns with the head, a little at its root and all the way under the jaw
    const y = P[i * 3 + 1] * scale, o = i * 4, at = bone.subarray(o, o + 4).indexOf(12); if (at < 0 || F[i * 2] > -3000 || y < .28) continue; const was = share[o + at], to = Math.round(255 * nape(y, P[i * 3] * scale, P[i * 3 + 2] * scale)), rest = 255 - was; let sum = 0;
    for (let j = o; j < o + 4; j++) if (j !== o + at) sum += share[j] = rest ? Math.floor(share[j] * (255 - to) / rest) : 0; share[o + at] = 255 - sum; }
  // A real elbow and knee bend over a hand's width of skin, not at a line: the two bones share the skin further up and down than the figure came with.
  for (let i = 0; i < n; i++) { const o = i * 4, side = P[i * 3] < 0 ? 1 : 0, f = F[i * 2] / 6000; for (const [up, lo, mid, half] of [[6 + side, 8 + side, 1, .3], [2 + side, 4 + side, 4.05, .34]]) { if (Math.abs(f - mid) > half) continue;
      let a = -1, b = -1, both = 0; for (let j = 0; j < 4; j++) { if (bone[o + j] === up && share[o + j]) a = j; else if (bone[o + j] === lo && share[o + j]) b = j; } if (a < 0 && b < 0) continue; both = (a < 0 ? 0 : share[o + a]) + (b < 0 ? 0 : share[o + b]);
      const free = () => { let m = 0; for (let j = 1; j < 4; j++) if (share[o + j] < share[o + m]) m = j; return share[o + m] ? -1 : m; }; if (a < 0) { a = free(); if (a < 0) continue; bone[o + a] = up; } if (b < 0) { b = free(); if (b < 0 || b === a) continue; bone[o + b] = lo; }
      const was = share[o + b] / both, to = mix(was, ease(mid - half, mid + half, f), .6), nb = Math.round(both * to); share[o + b] = nb; share[o + a] = both - nb; } }
  set('skinIndex', bone, 4); set('skinWeight', share, 4, true);
  // Under closed clothes only the parts an opening can show are drawn: the neck, the waist where a jacket lifts, the wrists and ankles, and the arms out of a T-shirt.
  let index = I; if (worn.top) { const short = worn.sleeve < 1, seen = i => { const x = Math.abs(P[i * 3] * scale), y = P[i * 3 + 1] * scale, far = wear[i * 3]; return far > 2.9 ? far > 4.3 || y > -.1 : far > -.5 ? short || far > 1.45 : short || y > .235 ? short || x < .07 : worn.open && y > .17 && P[i * 3 + 2] > 0 ? x < .06 : y < .13; }; const l = []; for (let i = 0; i < index.length; i += 3) if (seen(index[i]) && seen(index[i + 1]) && seen(index[i + 2])) l.push(index[i], index[i + 1], index[i + 2]); index = new Uint16Array(l); }
  // The head brings its own jaw and ears: the ones on this figure came through the cheeks as thin lines.
  { const l = [], low = i => F[i * 2] > -3000 || P[i * 3 + 1] * scale < .336; for (let i = 0; i < index.length; i += 3) if (low(index[i]) && low(index[i + 1]) && low(index[i + 2])) l.push(index[i], index[i + 1], index[i + 2]); index = new Uint16Array(l); }
  geo.setIndex(new THREE.BufferAttribute(index, 1)); return geo;
}

/* Skin and base layer in one go. `turn` is how far each hand is turned round against its elbow: real forearms twist along their whole length, so the skin does too.
   `elbow` is where the left elbow sits in the resting pose. */
export function bodyOf(look, { turn, elbow, within, tone = { value: new Float32Array(COUNT * 2) } }) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 }), u = { turn, elbow, within, tone, bare: { value: new THREE.Color(look.skin) }, layer: { value: new THREE.Color(look.layer || '#33383f') }, tall: { value: look.H }, deeper: { value: look.layered ? .055 : 0 },  gaiter: { value: new THREE.Vector4(...new THREE.Color(look.mask || '#1b1e1d').toArray(), !look.base && ['tube', 'skull', 'bandana'].includes(look.face) ? 1 : 0) } }, [sl, ss] = STUFF.skin, [kl, ks] = STUFF.nylon;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { patches: { value: patches() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 wear;attribute vec2 cave;attribute vec4 pull,swell;uniform float tone[${COUNT * 2}];varying vec2 vCave;uniform vec2 turn;uniform vec2 elbow;varying vec2 vWear;varying vec3 vRest,vFlat;
vec3 rolled(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vWear=wear.xy;vCave=cave;vRest=position;vFlat=normal;float s_=position.x<0.?-1.:1.,roll_=(s_>0.?turn.x:turn.y)*smoothstep(1.12,1.95,wear.x)*step(wear.x,2.5);vec3 k_=vec3(-s_*${Math.sin(ARM).toFixed(5)},${Math.cos(ARM).toFixed(5)},0.);objectNormal=rolled(objectNormal,k_,roll_);`)
      .replace('#include <begin_vertex>', `vec3 o_=vec3(s_*elbow.x,elbow.y,0.),transformed=o_+rolled(position-o_,k_,roll_);
#ifdef USE_SKINNING
// Muscles move: each one under this point of skin is thicker or thinner than at rest by what muscles.js measured on the bones.
transformed+=objectNormal*tall*1.6*(swell.x*tone[int(pull.x+.5)]+swell.y*tone[int(pull.y+.5)]+swell.z*tone[int(pull.z+.5)]+swell.w*tone[int(pull.w+.5)]);
#endif`);
    // Under cloth the body counts as a little further away than it is, so a fold that sinks into it still hides it.
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
// So does a neck with a neck tube or bandana over it: when the head turns, the cloth stays on top of the throat.
float deep_=max(wear.z*(.055+deeper*smoothstep(.06,.0,position.y/tall)),gaiter.w*.05*step(wear.x,-.5)*smoothstep(.27,.295,position.y/tall));if(deep_>0.){ vec4 far_=projectionMatrix*vec4(mvPosition.xyz*(1.+deep_*tall/length(mvPosition.xyz)),1.);gl_Position.z=far_.z/far_.w*gl_Position.w; }`).replace('#include <common>', '#include <common>\nuniform float tall,deeper;uniform vec4 gaiter;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWear,vCave;varying vec3 vRest,vFlat;uniform vec3 bare,layer;uniform vec4 gaiter;uniform float tall,within;')
      .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY)
      .replace('#include <color_fragment>', `#include <color_fragment>
if(within>.5&&vWear.x<-.5&&vRest.y>.2*tall||gaiter.w<.5&&vWear.x<-.5&&vWear.y>-.0012&&vRest.y>.27*tall)discard; // above the collar the face brings its own neck
float e_=vWear.y,w_=fwidth(e_)+1e-5,skin_=smoothstep(-w_,w_,e_);vec2 ux_,uy_,vx_,vy_;vec4 a_=lay(${sl}.,${ss.toFixed(3)},vRest,vFlat,ux_,uy_),b_=lay(${kl}.,${(ks * .6).toFixed(3)},vRest,vFlat,vx_,vy_);
float joint_=smoothstep(.13,.0,abs(vWear.x-1.))*.5; // skin is a little redder over the elbow
vec3 flesh_=bare*(.86+.18*a_.b/.784)*mix(vec3(1.),vec3(1.03,.9,.86),joint_)*(1.-.35*smoothstep(.007,0.,e_));
// shade gathers in the folds of skin, and what stands out (knuckles of the spine, collar bones, the tendons of the wrist) catches a little more light
float fold_=clamp(smoothstep(.0002,.0016,vCave.x)*.45+smoothstep(.001,.006,vCave.y)*.3,0.,.7),ridge_=smoothstep(.0004,.003,-vCave.x);flesh_*=mix(vec3(1.),vec3(.5,.36,.32),fold_)*(1.+.05*ridge_);float form_=1.-.5*fold_+.32*ridge_;
float seam_=smoothstep(w_,0.,abs(e_+.006)-.0004)*.35;vec3 worn_=layer*(.7+.4*b_.b)*(1.-seam_)*form_; // snug cloth shows the shape under it
diffuseColor.rgb=mix(worn_,flesh_,skin_);if(gaiter.w>.5&&vWear.x<-.5&&vRest.y>.262*tall){ skin_=0.;diffuseColor.rgb=gaiter.rgb*(.7+.4*b_.b); } // the neck tube goes on down inside the collar`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.8-.14*ridge_,clamp(.62+.12*fold_-.1*ridge_+(.5-a_.a)*.12,.4,.9),skin_);')
      .replace('#include <normal_fragment_maps>', 'normal=press(normal,mix((b_.rg-.502)*.55,(a_.rg-.502)*.3,skin_),mix(vx_,ux_,skin_),mix(vy_,uy_,skin_));')
      // Light goes a little way into skin and comes out red, the same as on the face
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float l_=dot(normalize(vNormal),directionalLights[0].direction);reflectedLight.directDiffuse+=skin_*diffuseColor.rgb*directionalLights[0].color*vec3(.11,.03,.015)*smoothstep(-.35,.05,l_)*(1.-smoothstep(.05,.6,l_)); }
#endif`); shine(s); };
  m.customProgramCacheKey = () => 'body'; return m;
}

/* The same body as a few rounded limbs, for cloth to rest on. Each has a bone, two ends in that bone's own space, and the half width (side to side) and half depth
   (front to back) at each end, in metres. They sit just inside the skin and follow every body setting. `s`: the part settings from figure(). */
const LIMBS = [
  [0, [0, -.03, -.004], [.0, .03, .002], [.086, .058], [.075, .058]], [0, [.042, -.034, -.024], [.042, -.03, -.022], [.042, .036], [.042, .036]], // hips and seat
  [10, [0, 0, .004], [0, .06, .01], [.073, .057], [.067, .05]], [11, [0, .01, .009], [0, .07, .005], [.068, .053], [.08, .058]], [1, [0, .19, .005], [0, .235, .002], [.084, .059], [.084, .053]], [1, [.02, .3, -.006], [.1, .266, -.006], [.018, .022], [.022, .034]], [1, [0, .29, -.005], [0, .35, .002], [.036, .036], [.034, .03]],
  [2, [0, 0, -.008], [-.006, -.12, .008], [.045, .05], [.045, .047]], [2, [-.006, -.12, .008], [-.003, -.235, -.002], [.045, .047], [.031, .035]], [4, [-.003, 0, -.002], [.004, -.075, -.014], [.031, .035], [.031, .033]], [4, [.004, -.075, -.014], [.002, -.23, 0], [.031, .033], [.016, .026]],
  [6, [.002, 0, -.001], [-.003, -.09, 0], [.026, .036], [.025, .028]], [6, [-.003, -.09, 0], [0, -.175, .004], [.025, .028], [.021, .021]], [8, [0, 0, .004], [0, -.04, .002], [.021, .021], [.02, .021]], [8, [0, -.04, .002], [0, -.145, 0], [.02, .021], [.0098, .0138]]
];
export function limbsOf({ H, g, s }, L) {
  const w = Math.sqrt(g), fat = mix(1, w, .7), k = { spine: L.torso / (CUT.torso * H), 2: L.thigh / (CUT.thigh * H), 4: L.shin / (CUT.shin * H), 6: L.up / (CUT.up * H), 8: L.fore / (CUT.fore * H) };
  const wide = (b, low) => b === 0 ? [w * s.hips, w * s.hips] : b === 10 ? [w * s.waist, w * s.waist] : b === 11 ? [w * (s.waist + s.shoulders) / 2, w * (s.waist + s.chest) / 2] : b === 1 ? [w * (1 + s.shoulders) / 2, w * s.chest] : b === 2 ? [fat * s.legs, fat * s.legs] : b === 4 ? (low ? [1, 1] : [fat * s.legs, fat * s.legs]) : b === 8 && low ? [1, 1] : [fat * s.arms, fat * s.arms];
  return LIMBS.flatMap(([b, p, q, r, t]) => { const end = (e, f, low) => { const [u, v] = wide(b, low), long = b < 2 || b > 9 ? k.spine : k[b]; return { at: [e[0] * (b < 2 ? u : 1) * H, e[1] * long * H, e[2] * H], r: [f[0] * u * H, f[1] * v * H] }; }, A = end(p, r, false), B = end(q, t, b === 4 ? q[1] < -.2 : b === 8 && q[1] < -.1), pair = b > 1 && b < 10 || p[0] || q[0];
    return (pair ? [1, -1] : [1]).map(side => ({ bone: b > 1 && b < 10 && side < 0 ? b + 1 : b, a: [A.at[0] * side, A.at[1], A.at[2]], b: [B.at[0] * side, B.at[1], B.at[2]], ra: A.r, rb: B.r })); });
}
