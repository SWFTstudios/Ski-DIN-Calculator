/* The riders' faces: six real head shapes on one mesh, one skin picture that takes any skin tone, and hair and beards grown in layers.
   tools/face/build.py makes the files, from MakeHuman's free (CC0) head. Sizes are in body heights, in the same space as kit.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { LAY, shine } from './stuff.js';
import { PARTS } from './feelings.js';
export const PEOPLE = ['one', 'two', 'three', 'four', 'five', 'six'];
let mesh = null, picture = null, units = null;
export function unpackFace(buffer) {
  const n = new DataView(buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), T = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array }, a = {};
  for (const [k, [at, size, type]] of Object.entries(h.parts)) a[k] = new T[type](buffer, 4 + n + at, size); return mesh = { ...h, ...a };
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

/* One face, H tall. `inside(p)` moves a point in under the hat, goggles or neck tube. Returns the skin, and the hair and beard if there are any. */
export function makeFace(H, look, inside, { hair, beard, lite, hidden, tame } = {}) {
  const n = mesh.count, who = Math.max(0, PEOPLE.indexOf(look.head)), S = mesh.shapes.subarray(who * n * 3, who * n * 3 + n * 3), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), wear = mesh.wear, p = [0, 0, 0], under = new Uint8Array(n), seen = [];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[k] = S[i * 3 + k] * mesh.scale; inside(p); under[i] = hidden?.(p) ? 1 : 0; pos[i * 3] = p[0] * H; pos[i * 3 + 1] = p[1] * H; pos[i * 3 + 2] = p[2] * H; uv[i * 2] = mesh.uv[i * 2] / 65535 * 2; uv[i * 2 + 1] = mesh.uv[i * 2 + 1] / 65535 * 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('wear', new THREE.BufferAttribute(wear, 3, true)); g.setIndex(new THREE.BufferAttribute(mesh.index, 1)); g.computeVertexNormals();
  for (let i = 0; i < mesh.index.length; i += 3) { const [a, b, c] = mesh.index.subarray(i, i + 3); if (!(under[a] && under[b] && under[c])) seen.push(a, b, c); } // what is `hidden` under the hat, goggles or neck tube is never drawn
  { const N = g.attributes.normal, at = new Map(), v = [0, 1, 2]; // the seam at the back shares its normals, so it doesn't show
    for (let i = 0; i < n; i++) { const k = S[i * 3] + ',' + S[i * 3 + 1] + ',' + S[i * 3 + 2], j = at.get(k); if (j === undefined) at.set(k, i); else { const s = v.map(q => N.array[i * 3 + q] + N.array[j * 3 + q]), l = Math.hypot(...s) || 1; for (const q of v) N.array[i * 3 + q] = N.array[j * 3 + q] = s[q] / l; } } }
  g.setIndex(seen);
  const grow = (slot, long, L) => { // the same skin again, L times, each a little further out
    const pick = [], idx = [], to = new Map(), I = mesh.index; for (let i = 0; i < I.length; i += 3) if (pos[I[i] * 3 + 1] < .036 * H && wear[I[i] * 3 + slot] + wear[I[i + 1] * 3 + slot] + wear[I[i + 2] * 3 + slot] > 60) for (let k = 0; k < 3; k++) { let q = to.get(I[i + k]); if (q === undefined) { to.set(I[i + k], q = pick.length); pick.push(I[i + k]); } idx.push(q); }
    const m = pick.length, P = new Float32Array(m * L * 3), N = new Float32Array(m * L * 3), W = new Float32Array(m * L * 3), U = new Float32Array(m * L * 2), all = [], nor = g.attributes.normal.array;
    for (let l = 0; l < L; l++) { const t = (l + .3) / L; pick.forEach((i, k) => { const o = l * m + k, w = wear[i * 3 + slot] / 255, d = t * long * H * (.35 + .65 * w) * (slot === 2 && tame ? tame(pos[i * 3] / H, pos[i * 3 + 1] / H, pos[i * 3 + 2] / H) : 1); for (let q = 0; q < 3; q++) { P[o * 3 + q] = pos[i * 3 + q] + nor[i * 3 + q] * d - (q === 1 ? d * t * (slot === 1 ? .55 : .15) : 0); N[o * 3 + q] = nor[i * 3 + q]; } W[o * 3] = t; W[o * 3 + 1] = w; W[o * 3 + 2] = wear[i * 3] / 255; U[o * 2] = uv[i * 2]; U[o * 2 + 1] = uv[i * 2 + 1]; }); for (const i of idx) all.push(i + l * m); }
    const f = new THREE.BufferGeometry(); f.userData = { pick, layers: L, was: P.slice() }; f.setAttribute('position', new THREE.BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.BufferAttribute(N, 3)); f.setAttribute('wear', new THREE.BufferAttribute(W, 3)); f.setAttribute('uv', new THREE.BufferAttribute(U, 2)); f.setIndex(all); return f; };
  const made = { skin: g, hair: hair && grow(2, .0075, lite ? 3 : 6), beard: beard && grow(1, .0145, lite ? 4 : 8) };
  if (!units) return made;
  /* Where the lips meet, so the teeth sit right behind them in every head. */
  let seam = [0, -.052, .078]; { let far = 9; for (let i = 0; i < n; i++) { const x = pos[i * 3] / H, y = pos[i * 3 + 1] / H, z = pos[i * 3 + 2] / H; if (Math.abs(x) < .0015 && y < -.045 && y > -.0605 && z > .055 && z < far) { far = z; seam = [0, y, z]; } } }
  /* How far each point lies behind the lips. The shader leaves out what is deep, so the teeth show behind a clean edge. `room` is how much chin there is below the lips. */
  const deep = new Float32Array(n), front = new Map(), cell = (x, y) => Math.round(x / .003) + ',' + Math.round(y / .003); let chin = 0;
  for (let i = 0; i < n; i++) { const x = pos[i * 3] / H, y = pos[i * 3 + 1] / H, z = pos[i * 3 + 2] / H, k = cell(x, y); if (z > (front.get(k) ?? -9)) front.set(k, z); if (Math.abs(x) < .006 && z > seam[2] - .012) chin = Math.min(chin, y); }
  for (let i = 0; i < n; i++) { const x = pos[i * 3] / H, y = pos[i * 3 + 1] / H, z = pos[i * 3 + 2] / H; if (Math.abs(x) < .027 && Math.abs(y - seam[1]) < .013 && z > .02) deep[i] = Math.max(0, front.get(cell(x, y)) - z) * 1000; }
  g.setAttribute('deep', new THREE.BufferAttribute(deep, 1)); seam[3] = seam[1] - chin;
  return { ...made, seam, move: mover(H, g, [made.hair, made.beard].filter(Boolean), pos.slice(), S, AWAKE[who]) };
}
const AWAKE = [1, .9, 1.45, .75, .85, .7]; // the heads were made with their eyelids half down
/* Gives a function that puts the face in shape: {movement: amount}, with the short names of PARTS in feelings.js. Costs nothing while the face holds still. */
function mover(H, g, fur, rest, S, awake) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, add = new Float32Array(n * 3), pairs = [], at = new Map(), last = {};
  for (let i = 0; i < n; i++) { const k = S[i * 3] + ',' + S[i * 3 + 1] + ',' + S[i * 3 + 2], j = at.get(k); if (j === undefined) at.set(k, i); else pairs.push(j, i); }
  const all = Object.entries(PARTS).flatMap(([k, unit]) => unit.includes('*') ? [[k, 'L', unit.replace('*', 'left')], [k, 'R', unit.replace('*', 'right')]] : [[k, '', unit]]).filter(a => units[a[2]]);
  return face => {
    let news = false; const now = all.map(([k, side, unit]) => { let w = (face[k] || 0) + (side ? face[k + side] || 0 : 0); w = Math.max(0, Math.min(k === 'wide' ? 2.6 : 1.2, k === 'wide' ? w + awake * Math.max(0, 1 - (face.shut || 0) - (face['shut' + side] || 0)) * (1 - .6 * Math.min(1, (face.squint || 0) + (face['squint' + side] || 0))) : w)); if (Math.abs(w - (last[unit] || 0)) > .003 || !w !== !last[unit]) news = true; return w; }); if (!news) return false;
    add.fill(0); all.forEach(([, , unit], j) => { const w = last[unit] = now[j]; if (!w) return; const { which, by } = units[unit]; for (let i = 0; i < which.length; i++) { const o = which[i] * 3; add[o] += by[i * 3] * w; add[o + 1] += by[i * 3 + 1] * w; add[o + 2] += by[i * 3 + 2] * w; } });
    for (let i = 0; i < n * 3; i++) P.array[i] = rest[i] + add[i] * H; P.needsUpdate = true; g.computeVertexNormals();
    for (let i = 0; i < pairs.length; i += 2) { const a = pairs[i] * 3, b = pairs[i + 1] * 3, x = N.array[a] + N.array[b], y = N.array[a + 1] + N.array[b + 1], z = N.array[a + 2] + N.array[b + 2], l = Math.hypot(x, y, z) || 1; N.array[a] = N.array[b] = x / l; N.array[a + 1] = N.array[b + 1] = y / l; N.array[a + 2] = N.array[b + 2] = z / l; }
    for (const f of fur) { const { pick, layers, was } = f.userData, a = f.attributes.position.array, m = pick.length; for (let l = 0; l < layers; l++) for (let k = 0; k < m; k++) { const o = (l * m + k) * 3, i = pick[k] * 3; for (let q = 0; q < 3; q++) a[o + q] = was[o + q] + add[i + q] * H; } f.attributes.position.needsUpdate = true; }
    return true;
  };
}

/* The eyes and what is behind the lips, in one piece that moves by itself: `u.gaze` turns the eyes [left, up] in radians, `u.squint_` turns them to the nose,
   and `u.jaw` is how far the mouth is open. `kind` tells the parts apart: 0 the eyes, 1 upper teeth and the dark of the mouth, 2 what hangs on the jaw. */
const EYE = [.0244, .0044, .0547], BALL = .0142;
export function makeEyes(H, seam) {
  const P = [], N = [], C = [], K = [], I = [], put = (g, kind, color, dx = 0, dy = 0, dz = 0) => { const p = g.attributes.position, m = g.attributes.normal, from = P.length / 3, c = new THREE.Color(), x = g.index || { count: p.count, getX: i => i }; for (let i = 0; i < p.count; i++) { P.push((p.getX(i) + dx) * H, (p.getY(i) + dy) * H, (p.getZ(i) + dz) * H); N.push(m.getX(i), m.getY(i), m.getZ(i)); c.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color); C.push(c.r, c.g, c.b); K.push(kind); } for (let i = 0; i < x.count; i++) I.push(from + x.getX(i)); };
  for (const s of [1, -1]) put(new THREE.SphereGeometry(BALL, 20, 14).rotateX(Math.PI / 2), 0, '#fff', s * EYE[0], EYE[1], EYE[2]);
  const [, y, z, room = .034] = seam, low = Math.min(1, room / .034), arch = (r, d, lo, hi, dark) => { const g = new THREE.PlaneGeometry(1, 1, 60, 4), p = g.attributes.position, t = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + .5, a = u * 1.45, gap = Math.abs(((u + 1) * 6.5 % 1) - .5) * 2, tip = Math.max(0, gap - .8) * 5; t.push(tip); p.setXYZ(i, Math.sin(a) * r, lo + (hi - lo) * v + (dark ? 0 : tip * .0006 * (hi > 0 ? 1 - v : -v)), (Math.cos(a) - 1) * d - tip * .0005); } g.computeVertexNormals(); g.userData.t = t; return g; };
  const upper = arch(.0215, .021, .0008, .0095), lower = arch(.0195, .02, -.0085 * low, -.0012);
  for (const [g, kind, dz] of [[upper, 1, -.0045], [lower, 2, -.0062]]) { let i = 0; put(g, kind, () => { const t = g.userData.t[i++]; return t > .4 ? '#b9ab98' : '#f1ebdf'; }, 0, y, z + dz); }
  for (const [kind, h, r] of [[1, .0118, .0042], [2, -.0105 * low, .0042 * low * low]]) put(new THREE.TorusGeometry(.0205, r, 6, 24, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 1.02), kind, '#a24a4a', 0, y + h, z - .027 - (1 - low) * .012);
  put(new THREE.SphereGeometry(1, 16, 10).scale(.0125, .0042, .017), 2, '#a5484c', 0, y - .0068 * low, z - .0215); // the tongue
  { const g = new THREE.SphereGeometry(1, 20, 14).scale(.0245, .0155 * (.45 + .55 * low), .0245), x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; put(g, 3, '#1d0807', 0, y + .001, z - .0315); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['kind', K, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); return g;
}
export function eyesOf(look, H) {
  const u = { gaze: { value: new THREE.Vector2() }, squint_: { value: 0 }, jaw: { value: 0 }, iris: { value: new THREE.Color(look.iris || ['#5b3a22', '#4c6f86', '#3a2416', '#40281a', '#5d7350', '#33211a'][Math.max(0, PEOPLE.indexOf(look.head))]) }, tall: { value: H } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;uniform float jaw,tall;varying float vKind;varying vec3 vBall;').replace('#include <begin_vertex>', `#include <begin_vertex>
vKind=kind;vBall=normal;
if(kind>1.5&&kind<2.5){ transformed.y-=jaw*.0235*tall;transformed.z-=jaw*.0165*tall; }if(kind>2.5&&position.y<0.)transformed.y-=jaw*.024*tall*step(normal.y,.2);`).replace('#include <common>', '#include <common>\nvarying float vSide;').replace('vKind=kind;', 'vKind=kind;vSide=sign(position.x);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKind,vSide;varying vec3 vBall;uniform vec2 gaze;uniform float squint_;uniform vec3 iris;').replace('#include <color_fragment>', `#include <color_fragment>
float wet_=0.;if(vKind<.5){ vec3 b=normalize(vBall);float yaw=gaze.x-squint_*vSide*.42,up=gaze.y;vec3 at=vec3(sin(yaw)*cos(up),sin(up),cos(yaw)*cos(up));float r=acos(clamp(dot(b,at),-1.,1.)),w=fwidth(r);
 vec3 side=normalize(cross_(vec3(0.,1.,0.),at)),over=cross_(at,side);float a=atan(dot(b,over),dot(b,side)),ray=.5+.5*sin(a*23.+sin(a*7.)*3.);
 vec3 white=mix(vec3(.84,.82,.79),vec3(.74,.5,.45),smoothstep(.55,1.15,acos(clamp(b.z,-1.,1.))));vec3 col=iris*mix(.75,1.55,ray*smoothstep(.17,.4,r));col*=mix(1.,.28,smoothstep(.36,.47,r));
 diffuseColor.rgb=mix(col,white,smoothstep(.455-w,.485+w,r));diffuseColor.rgb*=smoothstep(.17-w,.2+w,r)*.97+.012;diffuseColor.rgb*=mix(1.,.45,smoothstep(.1,.62,b.y));wet_=1.; }
if(vKind>.5&&vKind<2.5)diffuseColor.rgb*=.82;if(vKind>2.5)diffuseColor.rgb*=.5;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.12,wet_);').replace('void main() {', 'vec3 cross_(vec3 a,vec3 b){ return vec3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x); }\nvoid main() {');
  }; m.customProgramCacheKey = () => 'eyes'; m.userData.u = u; return m;
}

export function skinOf(look) {
  const m = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 1, metalness: 0 }), who = PEOPLE.indexOf(look.head), u = { stubble: { value: look.face === 'beard' ? .9 : who < 3 ? .5 : 0 }, hairs: { value: new THREE.Color(look.hair || '#2a1d16') } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { face: { value: picture } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear;attribute float deep;varying float vOpen,vDeep;varying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen=wear.x;vDeep=deep;vFace=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOpen,vDeep;varying vec2 vFace;uniform sampler2D face;uniform float stubble;uniform vec3 hairs;')
      .replace('#include <color_fragment>', `#include <color_fragment>
if(vDeep>7.5)discard;
vec2 fx=dFdx(vFace),fy=dFdy(vFace),half_=vec2(.5,1.);float u_=clamp(fract(vFace.x),.002,.998);vec3 tint_=textureGrad(face,vec2(u_*.5,vFace.y),fx*half_,fy*half_).rgb*2.;
vec2 at_=vec2(.5+u_*.5,vFace.y);vec3 more_=textureGrad(face,at_,fx*half_,fy*half_).rgb;
diffuseColor.rgb*=pow(tint_,vec3(1.25));diffuseColor.rgb=mix(diffuseColor.rgb,hairs,more_.b*stubble*.62);
float open_=smoothstep(.0,.8,vOpen);diffuseColor.rgb*=mix(vec3(.34,.2,.17),vec3(1.),open_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.045,.04),smoothstep(3.,6.,vDeep));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(.98-more_.g*.86,.26,.9);')
      .replace('#include <normal_fragment_maps>', `{ vec2 e_=vec2(1./1024.,1./512.);float h0=more_.r,hx=textureGrad(face,at_+vec2(e_.x,0.),fx*half_,fy*half_).r-h0,hy=textureGrad(face,at_+vec2(0.,e_.y),fx*half_,fy*half_).r-h0;
normal=press(normal,vec2(-hx,-hy)*2.6,fx,fy); }`)
      .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY.slice(LAY.indexOf('vec3 press')))
      // Light goes a little way into skin and comes out red, which softens the edge of every shadow
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float w_=dot(normalize(vNormal),directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.11,.03,.015)*smoothstep(-.35,.05,w_)*(1.-smoothstep(.05,.6,w_)); }
#endif`); shine(s); };
  m.customProgramCacheKey = () => 'skin'; return m;
}
/* Hair is many thin layers with holes in them: each strand is a dot that gets smaller toward its tip. */
export function furOf(tone, curl = 0) {
  const m = new THREE.MeshStandardMaterial({ color: tone, roughness: .75, metalness: 0, side: THREE.DoubleSide }); m.defines = { ...m.defines, CURL: curl.toFixed(2) };
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear;varying vec3 vWear;varying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear=wear;vFace=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWear;varying vec2 vFace;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q=vFace*vec2(230.,118.);float t=vWear.x;q+=vec2(sin(q.y*.55+floor(q.x*.2)*1.7+t*3.)*(.5+CURL*1.6),t*(1.6-CURL)+cos(q.x*.4)*CURL);vec2 i=floor(q),f=fract(q)-.5;float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),far=smoothstep(.35,1.1,max(fwidth(vFace.x)*230.,fwidth(vFace.y)*118.));
  f+=(vec2(r,fract(r*17.3))-.5)*.5;float keep=mix(step(length(f),.62*(1.-t*.72)*smoothstep(0.,.35,vWear.y)*(.65+.5*r)),step(t*.9+.05,vWear.y*(.75+.25*r)),far);if(keep<.5)discard;
  diffuseColor.rgb*=mix(.32,1.25,t)*(.7+.6*r)*mix(.6,1.,vWear.z); }`); shine(s); };
  m.customProgramCacheKey = () => 'fur'; return m;
}
